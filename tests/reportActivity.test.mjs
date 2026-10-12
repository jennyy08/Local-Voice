import test from 'node:test';
import assert from 'node:assert/strict';
import { parseFollowedIds, parseSeenUpdates, reportRevision, hasUnreadUpdate } from '../src/lib/reportActivity.ts';

const issue = { id: 'report-1', status: 'Open', votes: 1 };
test('existing bookmarks migrate, malformed IDs and duplicate IDs are rejected', () => {
  assert.deepEqual(parseFollowedIds('["report-1", "report-1", 2, null, "", "bad/path"]'), ['report-1']);
  for (const raw of ['broken', '{}', 'null', null]) assert.deepEqual(parseFollowedIds(raw), []);
});
test('seen updates survive a storage round trip and reject invalid values', () => {
  const seen = { 'report-1': 'update-1' };
  assert.deepEqual(parseSeenUpdates(JSON.stringify(seen)), seen);
  assert.deepEqual(parseSeenUpdates('{"good":"update-1","bad":4}'), { good: 'update-1' });
  for (const raw of ['broken', '[]', 'null', null]) assert.deepEqual(parseSeenUpdates(raw), {});
});
test('votes do not notify followers, but same-status updates and status changes do', () => {
  const seen = { [issue.id]: reportRevision(issue) };
  assert.equal(hasUnreadUpdate({ ...issue, votes: 30 }, seen), false);
  assert.equal(hasUnreadUpdate({ ...issue, lastUpdateId: 'update-1' }, seen), true);
  assert.equal(hasUnreadUpdate({ ...issue, status: 'Resolved' }, seen), true);
});
test('marking a revision read leaves subsequent updates unread', () => {
  const first = { ...issue, lastUpdateId: 'update-1' };
  const seen = { [issue.id]: reportRevision(first) };
  assert.equal(hasUnreadUpdate(first, seen), false);
  assert.equal(hasUnreadUpdate({ ...first, lastUpdateId: 'update-2' }, seen), true);
});
test('migrated bookmarks have no invented unread history before initialization', () => {
  assert.equal(hasUnreadUpdate(issue, {}), false);
});
