import test from 'node:test';
import assert from 'node:assert/strict';
import { generateStressData } from '../scripts/stress-data.js';

test('stress fixture meets the minimum volume and gives every member ten tasks across five issues', () => {
  const { members, issues, tasks } = generateStressData(new Date('2026-12-01T12:00:00Z'));
  assert.equal(members.length, 20);
  assert.equal(issues.length, 60);
  assert.equal(tasks.length, 200);

  for (const member of members) {
    const assigned = tasks.filter((task) => task.assigneeId === member.id);
    assert.equal(assigned.length, 10);
    assert.equal(new Set(assigned.map((task) => task.issueId)).size, 5);
  }
  assert.ok(tasks.every((task) => issues.some((issue) => issue.id === task.issueId)));
});
