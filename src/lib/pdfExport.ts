// pdfExport.ts — builds the "proof of income" PDF: a clean statement of
// logged sales carrying the ledger's running hash + a short human-checkable
// code, so a bank/embassy/TRA officer can see the figures were not silently
// altered since they were recorded.

import { jsPDF } from 'jspdf';
import type { LedgerRecord } from './db';
import { isSale, isCorrection } from './db';
import { shortCode } from './hashchain';

function fmtTZS(n: number): string {
  return new Intl.NumberFormat('en-TZ').format(Math.round(n));
}

export interface ProofPdfOptions {
  sellerName?: string;
  handle?: string;
  entries: LedgerRecord[];
  chainOk: boolean;
}

export function buildProofPdf(opts: ProofPdfOptions): jsPDF {
  const { sellerName, handle, entries, chainOk } = opts;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const marginX = 48;
  let y = 56;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(74, 59, 99);
  doc.text('Halali — Proof of Income Statement', marginX, y);
  y += 22;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(90, 80, 100);
  doc.text(`Generated ${new Date().toLocaleString('en-TZ')}`, marginX, y);
  y += 14;
  if (sellerName) {
    doc.text(`Seller: ${sellerName}${handle ? ` (${handle})` : ''}`, marginX, y);
    y += 14;
  }
  y += 8;

  const sales = entries.filter((e) => isSale(e.payload));
  const corrections = entries.filter((e) => isCorrection(e.payload));
  const total = sales.reduce((s, e) => s + (isSale(e.payload) ? e.payload.amount : 0), 0)
    + corrections.reduce((s, e) => {
      if (!isCorrection(e.payload) || typeof e.payload.amount !== 'number') return s;
      const correction = e.payload;
      const original = sales.find((o) => o.seq === correction.correctsSeq);
      const originalAmount = original && isSale(original.payload) ? original.payload.amount : 0;
      return s + (correction.amount! - originalAmount);
    }, 0);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(74, 59, 99);
  doc.text(`Total logged income: TZS ${fmtTZS(total)}`, marginX, y);
  y += 12;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(90, 80, 100);
  doc.text(`${sales.length} sale${sales.length === 1 ? '' : 's'} logged, ${corrections.length} correction${corrections.length === 1 ? '' : 's'}`, marginX, y);
  y += 20;

  doc.setDrawColor(183, 159, 209);
  doc.line(marginX, y, 548, y);
  y += 18;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(74, 59, 99);
  doc.text('#', marginX, y);
  doc.text('Date', marginX + 30, y);
  doc.text('Item', marginX + 130, y);
  doc.text('Amount (TZS)', 480, y, { align: 'right' });
  y += 8;
  doc.setDrawColor(230, 220, 240);
  doc.line(marginX, y, 548, y);
  y += 14;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  for (const e of sales.slice(0, 40)) {
    if (!isSale(e.payload)) continue;
    if (y > 760) {
      doc.addPage();
      y = 56;
    }
    doc.setTextColor(90, 80, 100);
    doc.text(String(e.seq), marginX, y);
    doc.text(new Date(e.createdAt).toLocaleDateString('en-TZ'), marginX + 30, y);
    doc.text(e.payload.item.slice(0, 42), marginX + 130, y);
    doc.text(fmtTZS(e.payload.amount), 480, y, { align: 'right' });
    y += 15;
  }

  y += 14;
  doc.setDrawColor(183, 159, 209);
  doc.line(marginX, y, 548, y);
  y += 20;

  const tip = entries.length > 0 ? entries[entries.length - 1] : undefined;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(74, 59, 99);
  doc.text('Integrity verification', marginX, y);
  y += 16;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(90, 80, 100);
  doc.text(`Chain status: ${chainOk ? 'VERIFIED — unbroken' : 'BROKEN — do not rely on this statement'}`, marginX, y);
  y += 14;
  if (tip) {
    doc.text(`Verification code: ${shortCode(tip.hash)}`, marginX, y);
    y += 14;
    doc.setFontSize(8);
    doc.text(`Full chain tip hash: ${tip.hash}`, marginX, y);
    y += 16;
  }
  doc.setFontSize(8.5);
  doc.setTextColor(120, 110, 130);
  const note =
    'Each entry above is linked to the one before it by a SHA-256 hash chain stored on the seller\'s device. ' +
    'Re-running Halali\'s verifier over the same entries reproduces the tip hash above; any change to a past entry ' +
    'would change every hash after it. This proves the record has not been silently altered since it was created — ' +
    'it is not a government-certified seal.';
  const lines = doc.splitTextToSize(note, 500);
  doc.text(lines, marginX, y);

  return doc;
}
