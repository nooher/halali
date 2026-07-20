// hashchain.ts — tamper-evident append-only hash chain for Halali's ledger.
// Every entry commits to the previous entry's hash (like a lightweight
// blockchain), so editing or deleting a past entry breaks the chain from
// that point forward — detectable by anyone who recomputes it, with no
// trusted third party required. This is the engineering behind "hakuna
// tampering inawezekana": nothing is cryptographically certified by TRA,
// but nothing can be silently altered after the fact either.

export const GENESIS_HASH = '0'.repeat(64);

function canonicalize(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalize).join(',')}]`;
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalize(obj[k])}`).join(',')}}`;
}

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function computeEntryHash(
  seq: number,
  prevHash: string,
  createdAt: number,
  payload: Record<string, unknown>,
): Promise<string> {
  const canonical = `${seq}|${prevHash}|${createdAt}|${canonicalize(payload)}`;
  return sha256Hex(canonical);
}

export interface ChainLink<T> {
  seq: number;
  prevHash: string;
  hash: string;
  createdAt: number;
  payload: T;
}

/** Build the next link in the chain from the prior entry (or genesis, if none). */
export async function nextChainLink<T extends Record<string, unknown>>(
  prior: { seq: number; hash: string } | undefined,
  payload: T,
  createdAt: number = Date.now(),
): Promise<ChainLink<T>> {
  const seq = (prior?.seq ?? 0) + 1;
  const prevHash = prior?.hash ?? GENESIS_HASH;
  const hash = await computeEntryHash(seq, prevHash, createdAt, payload);
  return { seq, prevHash, hash, createdAt, payload };
}

export interface VerifyResult {
  ok: boolean;
  brokenAtSeq?: number;
  reason?: string;
  checked: number;
}

/** Recompute the whole chain and report the first broken link, if any. */
export async function verifyChain(entries: ChainLink<Record<string, unknown>>[]): Promise<VerifyResult> {
  const sorted = [...entries].sort((a, b) => a.seq - b.seq);
  let expectedPrev = GENESIS_HASH;
  let expectedSeq = 1;

  for (const entry of sorted) {
    if (entry.seq !== expectedSeq) {
      return { ok: false, brokenAtSeq: entry.seq, reason: 'sequence gap or reorder', checked: expectedSeq - 1 };
    }
    if (entry.prevHash !== expectedPrev) {
      return { ok: false, brokenAtSeq: entry.seq, reason: 'previous-hash link broken', checked: expectedSeq - 1 };
    }
    const recomputed = await computeEntryHash(entry.seq, entry.prevHash, entry.createdAt, entry.payload);
    if (recomputed !== entry.hash) {
      return { ok: false, brokenAtSeq: entry.seq, reason: 'entry content changed since it was recorded', checked: expectedSeq - 1 };
    }
    expectedPrev = entry.hash;
    expectedSeq++;
  }

  return { ok: true, checked: sorted.length };
}

/** Short human-checkable code from a hash (last 8 hex chars, upper-cased, grouped). */
export function shortCode(hash: string): string {
  const tail = hash.slice(-8).toUpperCase();
  return `${tail.slice(0, 4)}-${tail.slice(4)}`;
}
