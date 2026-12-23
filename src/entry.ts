import type { ActionTrace, CacheReadResult, TraceEntry } from 'e2e';

export function frameEntry(payload: ActionTrace, now: Date): string {
  return JSON.stringify({ schemaVersion: payload.keyedBy?.cacheSchema, createdAt: now.toISOString(), payload });
}

export function parseEntry(text: string): CacheReadResult {
  const entry = parseJson(text);
  return hasActionList(entry)
    ? { status: 'hit', entry, bytes: Buffer.byteLength(text) }
    : { status: 'invalid', reason: 'cache entry is not a recording' };
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function hasActionList(value: unknown): value is TraceEntry {
  return isObject(value) && isObject(value.payload) && Array.isArray(value.payload.actions);
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
