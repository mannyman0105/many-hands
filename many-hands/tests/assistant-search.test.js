import test from 'node:test';
import assert from 'node:assert/strict';
import { findMembers } from '../src/assistant/member-search.js';

test('member search returns only valid selected members and open-task counts', () => {
  const result = findMembers(
    { member_ids: ['member-a', 'missing', 'member-a'] },
    {
      members: [
        { id: 'member-a', name: 'Avery Morgan', email: 'avery@example.test', phone: '5550100001' },
        { id: 'member-b', name: 'Jordan Ellis', email: 'jordan@example.test', phone: '5550100002' },
      ],
      tasks: [
        { assigneeId: 'member-a', status: 'todo' },
        { assigneeId: 'member-a', status: 'doing' },
        { assigneeId: 'member-a', status: 'done' },
      ],
    },
  );

  assert.deepEqual(result, {
    count: 1,
    members: [{ member_id: 'member-a', name: 'Avery Morgan', open_tasks: 2 }],
  });
});

import { searchLocalIssues } from '../src/assistant/local-issue-search.js';
import { generateStressData } from '../scripts/stress-data.js';

test('on-device topic search finds pantry issues from a natural-language query', () => {
  const { issues } = generateStressData();
  const ids = searchLocalIssues('Where can I feed hungry people?', issues);
  assert.ok(ids.includes('stress_issue_02'));
  assert.ok(!ids.includes('stress_issue_03'));
  assert.deepEqual(searchLocalIssues('astronauts', issues), []);
});
