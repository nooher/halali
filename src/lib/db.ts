// db.ts — Halali's offline-first local store (IndexedDB via Dexie). Every
// sale, correction, and registration event is appended to a single
// hash-chained ledger (see hashchain.ts) — nothing is ever updated or
// deleted in place, so the trail stays both tamper-evident and fair
// (mistakes are fixed with a new correcting entry, never a silent edit).

import Dexie, { type EntityTable } from 'dexie';
import { nextChainLink, verifyChain, type VerifyResult } from './hashchain';
import type { Platform, SellerIdType } from '../types';

export interface SalePayload {
  kind: 'sale';
  item: string;
  amount: number;
  platform: Platform;
  buyerName?: string;
  buyerPhone?: string;
  source: 'manual' | 'momo-paste';
}

export interface CorrectionPayload {
  kind: 'correction';
  correctsSeq: number;
  reason: string;
  item?: string;
  amount?: number;
}

export interface RegistrationPayload {
  kind: 'registration';
  idType: SellerIdType;
  idNumber: string;
  name: string;
  phone: string;
  platform: Platform;
  handle: string;
}

export type LedgerPayload = SalePayload | CorrectionPayload | RegistrationPayload;

export interface LedgerRecord {
  id?: number;
  seq: number;
  prevHash: string;
  hash: string;
  createdAt: number;
  payload: LedgerPayload;
  synced: boolean;
}

class HalaliDB extends Dexie {
  ledger!: EntityTable<LedgerRecord, 'id'>;

  constructor() {
    super('halali');
    this.version(1).stores({
      ledger: '++id, seq, createdAt, synced',
    });
  }
}

export const db = new HalaliDB();

/** Append a new entry to the hash-chained ledger. Never updates or deletes an existing row. */
export async function appendLedgerEntry(payload: LedgerPayload): Promise<LedgerRecord> {
  const last = await db.ledger.orderBy('seq').last();
  const link = await nextChainLink(
    last ? { seq: last.seq, hash: last.hash } : undefined,
    payload as unknown as Record<string, unknown>,
  );
  const record: LedgerRecord = {
    seq: link.seq,
    prevHash: link.prevHash,
    hash: link.hash,
    createdAt: link.createdAt,
    payload,
    synced: false,
  };
  const id = await db.ledger.add(record);
  return { ...record, id };
}

/** Recompute the whole local chain and report whether it's intact. */
export async function verifyLedger(): Promise<VerifyResult> {
  const all = await db.ledger.orderBy('seq').toArray();
  return verifyChain(
    all.map((r) => ({
      seq: r.seq,
      prevHash: r.prevHash,
      hash: r.hash,
      createdAt: r.createdAt,
      payload: r.payload as unknown as Record<string, unknown>,
    })),
  );
}

export function isSale(p: LedgerPayload): p is SalePayload {
  return p.kind === 'sale';
}
export function isCorrection(p: LedgerPayload): p is CorrectionPayload {
  return p.kind === 'correction';
}
export function isRegistration(p: LedgerPayload): p is RegistrationPayload {
  return p.kind === 'registration';
}

/** Net sales total: sale amounts plus any corrections applied on top of them. */
export async function computeTotals(sinceMs?: number): Promise<{ total: number; count: number }> {
  const all = await db.ledger.orderBy('seq').toArray();
  const bySeq = new Map(all.map((r) => [r.seq, r]));
  let total = 0;
  let count = 0;
  for (const r of all) {
    if (sinceMs && r.createdAt < sinceMs) continue;
    if (isSale(r.payload)) {
      total += r.payload.amount;
      count++;
    } else if (isCorrection(r.payload) && typeof r.payload.amount === 'number') {
      const original = bySeq.get(r.payload.correctsSeq);
      if (original && isSale(original.payload)) {
        total += r.payload.amount - original.payload.amount;
      }
    }
  }
  return { total, count };
}
