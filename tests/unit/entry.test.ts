import { readTraceEntry } from '@e2e-dev/core/lib/cache/trace-read';
import type { ActionTrace } from 'e2e';
import { describe, expect, it } from 'vitest';
import { frameEntry, parseEntry } from '../../src/entry.ts';

const createdAt = '2026-12-22T10:00:00.000Z';
const now = new Date(createdAt);

const keyedBy = {
  cacheSchema: 'trace-1',
  policyVersion: 'conservative/6',
  project: 'acme-shop',
  platform: 'web',
  engineName: 'chromium',
  engineSpiVersion: 1,
  appIdentity: 'https://shop.example.com',
  agentContextDigest: 'b'.repeat(64),
};

const recording: ActionTrace = {
  actions: [
    { name: 'navigate', summary: 'navigate to "/checkout"', url: '/checkout' },
    { name: 'type', summary: 'type into textbox "Full name"', target: { role: 'textbox', name: 'Full name' }, value: 'Zoë Smith' },
    { name: 'tap', summary: 'tap button "Pay"', target: { role: 'button', name: 'Pay' } },
  ],
  executor: { name: 'e2e-default-agent', version: '2' },
  recordedFor: { testId: 'checkout.test.ts > pays by card', targetId: 'web', instructionDigest: 'a'.repeat(64), callIndex: 0 },
  recordedBy: { provider: 'anthropic', model: 'claude-opus-5-6' },
  summary: 'paid for the order',
  startPath: '/cart',
  endPath: '/thank-you',
  endAnchors: [{ role: 'heading', name: 'Thank you' }],
  endWaitMs: 4200,
  keyedBy,
};

describe('a stored entry', () => {
  it('reads back whole, and e2e accepts it', () => {
    const text = frameEntry(recording, now);
    const entry = { schemaVersion: 'trace-1', createdAt, payload: recording };

    expect(parseEntry(text)).toMatchObject({ status: 'hit', entry });
    expect(readTraceEntry(JSON.parse(text))).toEqual(entry);
  });

  it('keeps the version of a newer e2e, which stores an assertion without actions', () => {
    const assertion = {
      ...recording,
      actions: [],
      assertionDigest: 'c'.repeat(64),
      verify: [{ role: 'heading', check: 'exact', expected: 'Thank you' }],
      keyedBy: { ...keyedBy, cacheSchema: 'trace-2' },
    };

    expect(parseEntry(frameEntry(assertion, now))).toMatchObject({ status: 'hit', entry: { schemaVersion: 'trace-2', payload: assertion } });
  });

  it('is refused when it holds no actions', () => {
    expect(parseEntry('{"payload":{}}')).toMatchObject({ status: 'invalid' });
  });

  it('is refused when it is not JSON, without quoting typed text', () => {
    const result = parseEntry('Zoë Smith"}]}}');

    expect(result).toMatchObject({ status: 'invalid' });
    expect(JSON.stringify(result)).not.toContain('Zoë');
  });
});
