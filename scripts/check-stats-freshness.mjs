import { appendFileSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const day = 24 * 60 * 60 * 1000;

export function checkFreshness(generatedAt, now = Date.now()) {
  const timestamp = typeof generatedAt === 'string' ? Date.parse(generatedAt) : NaN;
  if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString() !== generatedAt) {
    return { ok: false, message: 'Last valid snapshot: unavailable. Missing or invalid generatedAt.' };
  }
  if (timestamp > now) {
    return { ok: false, message: 'Last valid snapshot: unavailable. generatedAt is in the future.' };
  }
  const age = now - timestamp;
  const ok = age <= 8 * day;
  const result = ok ? 'Fresh' : 'Stale: older than eight days';
  return {
    ok,
    message: `Last valid snapshot: ${generatedAt} (${(age / day).toFixed(2)} days old). ${result}.`
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let result;
  try {
    const snapshot = JSON.parse(readFileSync(process.argv[2], 'utf8'));
    result = checkFreshness(snapshot?.generatedAt);
  } catch {
    result = { ok: false, message: 'Last valid snapshot: unavailable. Cannot read or parse snapshot JSON.' };
  }
  console.log(result.message);
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, result.message + '\n');
  }
  if (!result.ok) process.exitCode = 1;
}
