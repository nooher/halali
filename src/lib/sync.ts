// sync.ts — pushes Dexie-queued offline ledger entries to Supabase once the
// device is back online. No-ops gracefully when Supabase isn't configured
// (offline-only demo mode) or when no seller is signed in.
//
// The Supabase table is insert-only by RLS policy + REVOKE UPDATE, DELETE —
// so even a compromised client credential can't rewrite history server-side;
// the server becomes an independent witness to what the device claimed at
// sync time. This mirrors the local hash chain's append-only guarantee.
//
// IMPORTANT: supabase-js never THROWS on a Postgrest/RLS rejection — it
// resolves with `{ data, error }`. Every insert below explicitly checks
// `.error` before marking a record synced.

import { db } from './db';
import { supabase, isConfigured } from './supabase';
import { withApiLogging } from './api-logger';

let syncing = false;

export async function syncPendingRecords(): Promise<{ synced: number; failed: number }> {
  if (!isConfigured() || syncing || !navigator.onLine) return { synced: 0, failed: 0 };

  const { data: userData } = await supabase.auth.getUser();
  const sellerId = userData.user?.id;
  if (!sellerId) return { synced: 0, failed: 0 };

  syncing = true;
  let synced = 0;
  let failed = 0;

  try {
    const pending = (await db.ledger.toArray()).filter((r) => !r.synced);
    for (const r of pending) {
      try {
        const { error } = await withApiLogging('ledger_entries.insert', () =>
          supabase.from('ledger_entries').insert({
            seller_id: sellerId,
            seq: r.seq,
            prev_hash: r.prevHash,
            hash: r.hash,
            created_at: new Date(r.createdAt).toISOString(),
            payload: r.payload,
          }),
        );
        if (error) throw new Error(error.message);
        await db.ledger.update(r.id!, { synced: true });
        synced++;
      } catch {
        failed++;
      }
    }
  } finally {
    syncing = false;
  }

  return { synced, failed };
}

/** Wire syncPendingRecords to app start + the browser's online event. */
export function initSync(): void {
  if (typeof window === 'undefined') return;
  void syncPendingRecords();
  window.addEventListener('online', () => {
    void syncPendingRecords();
  });
}
