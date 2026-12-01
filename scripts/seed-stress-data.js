import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, doc, getDocs, writeBatch } from 'firebase/firestore';
import { generateStressData } from './stress-data.js';

const projectId = 'demo-many-hands';
const emulator = { host: '127.0.0.1', port: 8080, rules: '' };
const { members, issues, tasks } = generateStressData();

const environment = await initializeTestEnvironment({ projectId, firestore: emulator });
try {
  await environment.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    const batch = writeBatch(db);
    for (const member of members) batch.set(doc(db, 'members', member.id), member);
    for (const issue of issues) batch.set(doc(db, 'issues', issue.id), issue);
    for (const task of tasks) batch.set(doc(db, 'tasks', task.id), task);
    await batch.commit();

    const collections = [
      ['members', members.length],
      ['issues', issues.length],
      ['tasks', tasks.length],
    ];
    for (const [name, expected] of collections) {
      const snapshot = await getDocs(collection(db, name));
      const actual = snapshot.docs.filter((item) => item.id.startsWith('stress_')).length;
      if (actual !== expected) throw new Error(`Expected ${expected} stress ${name}, found ${actual}.`);
    }
  });
  console.log(`Seeded the local Firestore emulator: ${members.length} members, ${issues.length} issues, ${tasks.length} tasks.`);
  console.log('The deterministic stress_* document ids make reruns safe; other documents are left untouched.');
} finally {
  await environment.cleanup();
}
