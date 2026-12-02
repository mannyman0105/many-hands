import { Firestore } from '@google-cloud/firestore';
import { firebaseConfig } from '../src/firebase.config.js';
import { generateStressData, assertStressData } from './stress-data.js';

const live = process.argv.includes('--live');
const projectId = live ? firebaseConfig.projectId : 'demo-many-hands';
if (live && process.env.FIRESTORE_EMULATOR_HOST) {
  throw new Error('Unset FIRESTORE_EMULATOR_HOST before selecting the live project.');
}
if (!live) process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080';

const db = new Firestore({ projectId });
const fixture = generateStressData();
const entries = Object.entries(fixture).flatMap(([collection, rows]) =>
  rows.map(row => ({ ref: db.collection(collection).doc(row.id), row }))
);
const refs = entries.map(entry => entry.ref);
try {
  const existing = await db.getAll(...refs);
  const batch = db.batch();
  let created = 0;
  for (const [i, snapshot] of existing.entries()) {
    if (snapshot.exists) continue;
    batch.create(entries[i].ref, entries[i].row);
    created++;
  }
  if (created) await batch.commit();

  const saved = { members: [], issues: [], tasks: [] };
  for (const snapshot of await db.getAll(...refs)) {
    if (!snapshot.exists) throw new Error('Missing record: ' + snapshot.ref.path);
    saved[snapshot.ref.parent.id].push({ ...snapshot.data(), id: snapshot.id });
  }
  assertStressData(saved);
  console.log(projectId + ': ' + created + ' records created.');
  console.log('Verified 20 members, 60 issues, and 200 tasks. Each member has 10 tasks across 5 issues.');
} finally {
  await db.terminate();
}
