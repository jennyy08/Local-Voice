// Only touches localhost emulators, never production. Run after starting
// firebase emulators:start --project demo-localvoice --config firebase.emulators.json
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, setDoc, Timestamp } from 'firebase/firestore';
const environment = await initializeTestEnvironment({ projectId: 'demo-localvoice', firestore: { host: '127.0.0.1', port: 8080 } });
const response = await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key', {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: 'admin@localvoice.test', password: 'local-demo-only', returnSecureToken: true }),
});
let account = await response.json();
if (!response.ok && account.error?.message === 'EMAIL_EXISTS') {
  account = await (await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@localvoice.test', password: 'local-demo-only', returnSecureToken: true }),
  })).json();
}
if (!account.localId) throw new Error('Could not create emulator demo account');
await environment.withSecurityRulesDisabled(async context => {
  const db = context.firestore();
  await setDoc(doc(db, 'admins', account.localId), { enabled: true });
  await setDoc(doc(db, 'reports/crosswalk-demo'), {
    title: 'Safer crossing near the school', description: 'The painted crosswalk is fading and drivers are not slowing down. Neighbours are gathering observations to share with 311.',
    category: 'Roads', status: 'In Review', date: 'Oct 10, 2026', createdAt: Timestamp.fromDate(new Date('2026-10-10T14:00:00Z')),
    votes: 12, lat: 45.411, lng: -75.69, location: 'Elgin Street & Gladstone Avenue', authorUid: 'resident', lastUpdateId: 'demo-update',
  });
  await setDoc(doc(db, 'reports/crosswalk-demo/updates/demo-update'), {
    message: 'A neighbourhood volunteer visited the crossing this morning and confirmed that the paint is worn. We are collecting details for a 311 report; no city response has been received.',
    status: 'In Review', source: 'localvoice_admin', authorUid: account.localId, createdAt: Timestamp.fromDate(new Date('2026-10-11T14:30:00Z')),
  });
  await setDoc(doc(db, 'reports/park-demo'), {
    title: 'Overflowing bin by the park entrance', description: 'The bin beside the main path needs emptying.', category: 'Waste', status: 'Open', date: 'Oct 12, 2026',
    createdAt: Timestamp.fromDate(new Date('2026-10-12T10:00:00Z')), votes: 3, lat: 45.42, lng: -75.69, authorUid: 'resident',
  });
});
await environment.cleanup();
console.log('Local demo ready. Sign in: admin@localvoice.test / local-demo-only (emulator only).');
