import { onDocumentDeleted } from "firebase-functions/v2/firestore";
import { onRequest } from "firebase-functions/v2/https";
import * as admin from "firebase-admin";
import { FieldValue } from "firebase-admin/firestore";
import { getDownloadURL } from "firebase-admin/storage";
import { randomUUID } from "node:crypto";
import { ReportError, reviewReport } from "./reports";

admin.initializeApp();
const db = admin.firestore();

async function checkQuota(uid: string, day: string) {
  const stats = db.collection("userStats").doc(uid);
  await db.runTransaction(async tx => {
    const previous = (await tx.get(stats)).data();
    const today = previous?.date === day ? previous : {};
    const count = today.count ?? 0;
    const attempts = today.attempts ?? 0;
    if (count >= 3 || attempts >= 15) {
      throw new ReportError(429, "Daily limit reached. Please try again tomorrow.");
    }
    tx.set(stats, { date: day, count, attempts: attempts + 1 });
  });
}

// Keep the existing URL so the hosting environment needs no new endpoint.
export const moderateContent = onRequest(
  { cors: true, secrets: ["OPENAI_MOD_KEY"], memory: "512MiB", concurrency: 2 },
  async (req, res) => {
    if (req.method !== "POST") {
      res.status(405).json({ error: "POST required" });
      return;
    }
    let uid: string;
    try {
      const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
      if (!token) throw new Error();
      uid = (await admin.auth().verifyIdToken(token)).uid;
    } catch {
      res.status(401).json({ error: "Please refresh the page and try again." });
      return;
    }

    try {
      const day = new Date().toISOString().slice(0, 10);
      await checkQuota(uid, day);
      const { report, photo } = await reviewReport(req.body);
      const ref = db.collection("reports").doc();
      const file = photo ? admin.storage().bucket().file("reports/" + ref.id + ".jpg") : null;
      try {
        let url: string | null = null;
        if (photo && file) {
          const token = randomUUID();
          await file.save(photo, {
            resumable: false,
            metadata: { contentType: "image/jpeg", metadata: { firebaseStorageDownloadTokens: token } },
          });
          url = await getDownloadURL(file);
        }
        const stats = db.collection("userStats").doc(uid);
        await db.runTransaction(async tx => {
          const current = (await tx.get(stats)).data();
          if (current?.date !== day || current.count >= 3) {
            throw new ReportError(429, "Daily limit reached. Please try again tomorrow.");
          }
          tx.update(stats, { count: current.count + 1 });
          tx.create(ref, {
            ...report, status: "Open", votes: 0, photo: url, authorUid: uid,
            createdAt: FieldValue.serverTimestamp(),
            date: new Date().toLocaleDateString("en-US", {
              timeZone: "America/Toronto", month: "short", day: "numeric", year: "numeric",
            }),
          });
        });
      } catch (failure) {
        // A commit can succeed even if the client lost its acknowledgement.
        // Keep the image if the report exists or Firestore cannot confirm its absence.
        if (file) {
          try {
            if (!(await ref.get()).exists) await file.delete({ ignoreNotFound: true });
          } catch {
            console.error("Could not verify report photo cleanup", ref.id);
          }
        }
        throw failure;
      }
      res.status(201).json({ reportId: ref.id });
    } catch (error) {
      if (error instanceof ReportError) {
        res.status(error.status).json({ error: error.message });
        return;
      }
      console.error("Could not publish report", error instanceof Error ? error.name : "unknown");
      res.status(503).json({ error: "Couldn't confirm publication. Check the feed before retrying." });
    }
  }
);

// Direct Firestore deletes are already restricted to the author or an admin.
// Use the backend's deterministic path; never trust a user-supplied photo URL.
export const removeReportPhoto = onDocumentDeleted(
  { document: "reports/{reportId}", region: "northamerica-northeast1", retry: true },
  async event => {
    const id = event.params.reportId;
    // Firestore can deliver the same event more than once.
    await admin.storage().bucket().file(`reports/${id}.jpg`).delete({ ignoreNotFound: true });
  }
);
