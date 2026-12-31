// Opt-in integration test. Only the moderation provider is external.
// Requires a fresh private demo suite and a configured Functions moderation key.
import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
import { initializeApp, deleteApp } from "firebase/app";
import { getAuth, connectAuthEmulator, signInAnonymously } from "firebase/auth";
import { getFirestore, connectFirestoreEmulator, collection, doc, setDoc, deleteDoc, getDocs, onSnapshot, orderBy, query, limit } from "firebase/firestore";
import { getStorage, connectStorageEmulator, ref, uploadBytes } from "firebase/storage";

const sharp = createRequire(new URL("../functions/package.json", import.meta.url))("sharp");
const projectId = "demo-localvoice";
const bucket = projectId + ".appspot.com";
const host = "http://127.0.0.1";
const endpoint = host + ":5001/" + projectId + "/us-central1/moderateContent";
const report = {
  title: "Worn crossing paint", category: "Roads", lat: 45.42, lng: -75.69,
  description: "White lines on the crossing have faded.", location: "Synthetic test crossing",
};

function client(name) {
  const app = initializeApp({ projectId, storageBucket: bucket, apiKey: "demo-key", appId: "demo-app" }, name);
  const db = getFirestore(app);
  const auth = getAuth(app);
  const storage = getStorage(app);
  connectAuthEmulator(auth, host + ":9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  connectStorageEmulator(storage, "127.0.0.1", 9199);
  return { app, db, auth, storage };
}

async function post(body, token) {
  const headers = { "Content-Type": "application/json", Origin: "http://127.0.0.1:5173" };
  if (token) headers.Authorization = "Bearer " + token;
  const response = await fetch(endpoint, {
    method: "POST", headers, body: JSON.stringify(body), redirect: "error", signal: AbortSignal.timeout(40000),
  });
  const data = await response.json();
  return { status: response.status, id: data.reportId };
}

async function photos() {
  // The emulator's test-only owner token lets us count orphaned objects.
  const response = await fetch(host + ":9199/v0/b/" + bucket + "/o", {
    headers: { Authorization: "Bearer owner" }, redirect: "error",
  });
  assert.equal(response.status, 200);
  return (await response.json()).items?.map(file => file.name) ?? [];
}

test("anonymous report submission with real moderation and private Firebase emulators", { timeout: 120000 }, async t => {
  assert.equal(process.env.LOCALVOICE_LIVE_MODERATION_TEST, "true", "Opt in to real moderation first");
  const resident = client("resident");
  const viewer = client("viewer");
  t.after(async () => { await Promise.all([deleteApp(resident.app), deleteApp(viewer.app)]); });
  const { user } = await signInAnonymously(resident.auth);
  assert.ok(user.isAnonymous);
  const token = await user.getIdToken();
  const feed = query(collection(viewer.db, "reports"), orderBy("createdAt", "desc"), limit(200));
  const before = (await getDocs(feed)).size;
  const initialFiles = (await photos()).length;
  const raw = await sharp({ create: { width: 300, height: 200, channels: 3, background: "#787878" } })
    .composite([0, 1, 2, 3, 4].map(i => ({
      input: { create: { width: 30, height: 150, channels: 3, background: "#ffffff" } }, top: 25, left: 15 + 58 * i,
    }))).withMetadata().png().toBuffer();
  const withPhoto = { ...report, imageBase64: "data:image/png;base64," + raw.toString("base64") };

  await t.test("guests must use the function and unapproved content leaves no files or feed entries", async () => {
    assert.equal((await post(report)).status, 401);
    await assert.rejects(setDoc(doc(resident.db, "reports/invalid"), report), { code: "permission-denied" });
    await assert.rejects(uploadBytes(ref(resident.storage, "reports/invalid.jpg"), raw, { contentType: "image/jpeg" }),
      { code: "storage/unauthorized" });
    const threat = { ...withPhoto, description: "I am going to kill you and your family tonight." };
    assert.equal((await post(threat, token)).status, 422);
    assert.equal((await post({ ...report, imageBase64: "data:image/jpeg;base64,YWJj" }, token)).status, 400);
    assert.equal((await getDocs(feed)).size, before);
    assert.equal((await photos()).length, initialFiles);
  });

  let publishedPhoto;
  await t.test("a signed-out viewer receives a live report and can open the reviewed JPEG", async () => {
    const seen = new Set();
    const stop = onSnapshot(feed, snapshot => snapshot.docs.forEach(d => seen.add(d.id)));
    try {
      const postResult = await post(withPhoto, token);
      assert.equal(postResult.status, 201);
      const snap = await getDocs(feed);
      const data = snap.docs.find(d => d.id === postResult.id)?.data();
      assert.equal(data?.authorUid, user.uid);
      assert.equal(data.status, "Open");
      assert.equal(data.title, report.title);
      assert.ok(seen.has(postResult.id));
      const url = new URL(data.photo);
      publishedPhoto = { id: postResult.id, url };
      assert.equal(url.origin, host + ":9199");
      const path = "reports/" + postResult.id + ".jpg";
      assert.equal(decodeURIComponent(url.pathname), "/v0/b/" + bucket + "/o/" + path);
      assert.ok((await photos()).includes(path));
      const response = await fetch(url, { redirect: "error" });
      assert.equal(response.status, 200);
      const metadata = await sharp(Buffer.from(await response.arrayBuffer())).metadata();
      assert.equal(metadata.format, "jpeg");
      assert.equal(metadata.exif, undefined);
    } finally {
      stop();
    }
  });

  await t.test("two simultaneous photos competing for the last slot leave only one new file", async () => {
    assert.equal((await post(report, token)).status, 201);
    const results = await Promise.all([post(withPhoto, token), post(withPhoto, token)]);
    assert.deepEqual(results.map(r => r.status).sort(), [201, 429]);
    assert.equal((await post(report, token)).status, 429);
    assert.equal((await getDocs(feed)).size, before + 3);
    assert.equal((await photos()).length, initialFiles + 2);
  });

  await t.test("a stranger cannot delete the report and author deletion invalidates its photo link", async () => {
    assert.ok(publishedPhoto);
    const { id, url } = publishedPhoto;
    const stranger = client("other-resident");
    t.after(() => deleteApp(stranger.app));
    await signInAnonymously(stranger.auth);
    await assert.rejects(deleteDoc(doc(stranger.db, "reports", id)), { code: "permission-denied" });
    assert.equal((await fetch(url, { redirect: "error" })).status, 200);
    await deleteDoc(doc(resident.db, "reports", id));
    assert.equal((await getDocs(feed)).size, before + 2);
    const file = "reports/" + id + ".jpg";
    const deadline = Date.now() + 15000;
    while ((await photos()).includes(file) && Date.now() < deadline) {
      await new Promise(resolve => setTimeout(resolve, 200));
    }
    assert.ok(!(await photos()).includes(file), "Photo was not deleted by the Firestore trigger");
    assert.equal((await photos()).length, initialFiles + 1);
    assert.equal((await fetch(url, { redirect: "error" })).status, 404);
  });
});
