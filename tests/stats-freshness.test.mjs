import assert from 'node:assert/strict';
import test from 'node:test';
import { checkFreshness } from '../scripts/check-stats-freshness.mjs';

const now = Date.parse('2026-12-29T12:00:00.000Z');
const day = 86400000;

test('the snapshot expires strictly after eight days', () => {
  for (const age of [7 * day, 8 * day, 8 * day + 1, 9 * day]) {
    const date = new Date(now - age).toISOString();
    const result = checkFreshness(date, now);
    assert.equal(result.ok, age <= 8 * day);
    assert.ok(result.message.includes(date));
  }
});

test('missing, malformed, impossible and future dates fail with an explanation', () => {
  for (const date of [undefined, null, 'invalid', '2026-02-30T00:00:00.000Z', new Date(now + 1).toISOString()]) {
    const result = checkFreshness(date, now);
    assert.ok(!result.ok);
    assert.match(result.message, /unavailable.*generatedAt/);
  }
});
