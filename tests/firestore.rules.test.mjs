import { before, after, beforeEach, test } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, writeBatch, serverTimestamp } from 'firebase/firestore';

let environment;
const projectId = 'demo-localvoice';
const report = { title: 'Crosswalk', description: 'Unsafe crossing', status: 'Open', authorUid: 'resident', lat: 45.4, lng: -75.7, votes: 0 };
before(async () => {
  environment = await initializeTestEnvironment({ projectId, firestore: { host: '127.0.0.1', port: 8080, rules: readFileSync('firestore.rules', 'utf8') } });
});
after(async () => { await environment?.cleanup(); });
beforeEach(async () => {
  await environment.clearFirestore();
  await environment.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), 'admins/admin'), { enabled: true });
    await setDoc(doc(context.firestore(), 'reports/report-1'), report);
  });
});
function publish(db, { id = 'update-1', parent = 'report-1', overrides = {}, parentOverrides = {} } = {}) {
  const batch = writeBatch(db);
  batch.set(doc(db, `reports/${parent}/updates/${id}`), { message: 'A local volunteer checked the crossing.', status: 'In Review', authorUid: 'admin', source: 'localvoice_admin', createdAt: serverTimestamp(), ...overrides });
  batch.update(doc(db, `reports/${parent}`), { status: 'In Review', lastUpdateId: id, updatedAt: serverTimestamp(), ...parentOverrides });
  return batch.commit();
}
test('admin can atomically publish and the public can read the timeline', async () => {
  await assertSucceeds(publish(environment.authenticatedContext('admin').firestore()));
  await assertSucceeds(getDoc(doc(environment.unauthenticatedContext().firestore(), 'reports/report-1/updates/update-1')));
});
test('residents and unauthenticated visitors cannot publish or forge status changes', async () => {
  for (const context of [environment.authenticatedContext('resident'), environment.unauthenticatedContext()]) {
    await assertFails(publish(context.firestore()));
    await assertFails(updateDoc(doc(context.firestore(), 'reports/report-1'), { status: 'Resolved', lastUpdateId: 'forged' }));
  }
});
test('new reports cannot inject a fake timeline revision or resolved status', async () => {
  const db = environment.authenticatedContext('resident').firestore();
  await assertSucceeds(setDoc(doc(db, 'reports/new'), report));
  await assertFails(setDoc(doc(db, 'reports/forged'), { ...report, lastUpdateId: 'fake' }));
  await assertFails(setDoc(doc(db, 'reports/resolved'), { ...report, status: 'Resolved' }));
});
test('events require trusted source, author, timestamp, valid content, and matching report revision', async () => {
  const db = environment.authenticatedContext('admin').firestore();
  for (const overrides of [{ message: '' }, { message: 'x'.repeat(1001) }, { source: 'city' }, { authorUid: 'other' }, { status: 'Crew assigned' }, { createdAt: new Date(0) }, { extra: 'field' }]) {
    await assertFails(publish(db, { overrides }));
  }
  await assertFails(publish(db, { parentOverrides: { lastUpdateId: 'different' } }));
  await assertFails(publish(db, { parentOverrides: { status: 'Resolved' } }));
  await assertFails(setDoc(doc(db, 'reports/report-1/updates/standalone'), { message: 'Unlinked', status: 'Open', authorUid: 'admin', source: 'localvoice_admin', createdAt: serverTimestamp() }));
});
test('events are immutable even for admins, and deleted reports hide their timeline', async () => {
  const db = environment.authenticatedContext('admin').firestore();
  await assertSucceeds(publish(db));
  const eventRef = doc(db, 'reports/report-1/updates/update-1');
  await assertFails(updateDoc(eventRef, { message: 'Rewritten' }));
  await assertFails(deleteDoc(eventRef));
  await assertSucceeds(deleteDoc(doc(db, 'reports/report-1')));
  await assertFails(getDoc(doc(environment.unauthenticatedContext().firestore(), 'reports/report-1/updates/update-1')));
});
test('existing resident voting remains allowed', async () => {
  const db = environment.authenticatedContext('resident').firestore();
  await assertSucceeds(updateDoc(doc(db, 'reports/report-1'), { votes: 1 }));
});
