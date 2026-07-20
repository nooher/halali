import { describe, it, expect } from 'vitest';
import { nextChainLink, verifyChain, GENESIS_HASH, shortCode } from '../lib/hashchain';

describe('hashchain', () => {
  it('builds a genesis-rooted chain and verifies clean', async () => {
    const first = await nextChainLink(undefined, { kind: 'sale', amount: 1000 });
    expect(first.seq).toBe(1);
    expect(first.prevHash).toBe(GENESIS_HASH);

    const second = await nextChainLink({ seq: first.seq, hash: first.hash }, { kind: 'sale', amount: 2000 });
    expect(second.seq).toBe(2);
    expect(second.prevHash).toBe(first.hash);

    const result = await verifyChain([first, second]);
    expect(result.ok).toBe(true);
    expect(result.checked).toBe(2);
  });

  it('detects a payload changed after the fact', async () => {
    const first = await nextChainLink(undefined, { kind: 'sale', amount: 1000 });
    const second = await nextChainLink({ seq: first.seq, hash: first.hash }, { kind: 'sale', amount: 2000 });

    const tampered = { ...first, payload: { ...first.payload, amount: 999999 } };
    const result = await verifyChain([tampered, second]);

    expect(result.ok).toBe(false);
    expect(result.brokenAtSeq).toBe(1);
  });

  it('detects a record deleted from the middle of the chain', async () => {
    const first = await nextChainLink(undefined, { kind: 'sale', amount: 1000 });
    const second = await nextChainLink({ seq: first.seq, hash: first.hash }, { kind: 'sale', amount: 2000 });
    const third = await nextChainLink({ seq: second.seq, hash: second.hash }, { kind: 'sale', amount: 3000 });

    // Deleting `second` leaves seq 3 pointing at a hash that no longer precedes it in the array.
    const result = await verifyChain([first, third]);
    expect(result.ok).toBe(false);
  });

  it('verifies correctly regardless of array retrieval order (sorts by seq first)', async () => {
    const first = await nextChainLink(undefined, { kind: 'sale', amount: 1000 });
    const second = await nextChainLink({ seq: first.seq, hash: first.hash }, { kind: 'sale', amount: 2000 });

    const result = await verifyChain([second, first]);
    expect(result.ok).toBe(true);
  });

  it('detects a duplicated sequence number', async () => {
    const first = await nextChainLink(undefined, { kind: 'sale', amount: 1000 });
    const second = await nextChainLink({ seq: first.seq, hash: first.hash }, { kind: 'sale', amount: 2000 });
    const forgedDuplicate = { ...second, seq: first.seq };

    const result = await verifyChain([first, forgedDuplicate]);
    expect(result.ok).toBe(false);
  });

  it('produces a stable short code from a hash', () => {
    const code = shortCode('a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2');
    expect(code).toMatch(/^[0-9A-F]{4}-[0-9A-F]{4}$/);
  });
});
