import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ShieldCheck, ShieldAlert, Download, PenLine, Link2 } from 'lucide-react';
import { useLang, t, type Lang } from '../lib/i18n';
import { db, verifyLedger, appendLedgerEntry, isSale, isCorrection, isRegistration } from '../lib/db';
import { shortCode } from '../lib/hashchain';
import { correctionSchema, fieldErrors } from '../lib/validation';
import { buildProofPdf } from '../lib/pdfExport';
import { useSellerAuth } from '../hooks/useSellerAuth';
import { MODULE_NAMES } from '../lib/moduleNames';
import type { VerifyResult } from '../lib/hashchain';

function fmt(n: number): string {
  return new Intl.NumberFormat('en-TZ').format(Math.round(n));
}

function fmtDateTime(ts: number, lang: Lang): string {
  return new Date(ts).toLocaleString(lang === 'sw' ? 'sw-TZ' : 'en-TZ', { dateStyle: 'medium', timeStyle: 'short' });
}

export default function Uthibitisho() {
  const { lang } = useLang();
  const { seller } = useSellerAuth();
  const entries = useLiveQuery(() => db.ledger.orderBy('seq').toArray(), []);
  const [verify, setVerify] = useState<VerifyResult | null>(null);
  const [checking, setChecking] = useState(false);
  const [correctSeq, setCorrectSeq] = useState('');
  const [correctAmount, setCorrectAmount] = useState('');
  const [correctReason, setCorrectReason] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showCorrect, setShowCorrect] = useState(false);

  async function runVerify() {
    setChecking(true);
    const result = await verifyLedger();
    setVerify(result);
    setChecking(false);
  }

  async function submitCorrection(e: React.FormEvent) {
    e.preventDefault();
    const parsed = correctionSchema.safeParse({
      correctsSeq: Number(correctSeq),
      amount: correctAmount,
      reason: correctReason,
    });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    await appendLedgerEntry({
      kind: 'correction',
      correctsSeq: parsed.data.correctsSeq,
      amount: parsed.data.amount,
      reason: parsed.data.reason,
    });
    setCorrectSeq('');
    setCorrectAmount('');
    setCorrectReason('');
    setShowCorrect(false);
  }

  async function exportPdf() {
    const all = entries ?? [];
    const result = verify ?? (await verifyLedger());
    const doc = buildProofPdf({ sellerName: seller?.name, handle: seller?.handle, entries: all, chainOk: result.ok });
    doc.save(`halali-proof-of-income-${new Date().toISOString().slice(0, 10)}.pdf`);
  }

  const sales = (entries ?? []).filter((e) => isSale(e.payload));
  const tip = entries && entries.length > 0 ? entries[entries.length - 1] : undefined;

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10">
      <div className="flex items-center gap-3 mb-2">
        <div className="h-11 w-11 rounded-xl bg-lilac-deep flex items-center justify-center text-white">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <h1 className="font-bold text-2xl text-plum">{t(lang, MODULE_NAMES.uthibitisho)}</h1>
      </div>
      <p className="text-plum/60 mb-8 max-w-2xl">
        {t(lang, {
          sw: 'Kila rekodi imeunganishwa kwa hash na iliyotangulia — ukibadilisha rekodi ya zamani, mnyororo unavunjika mahali hapo. Hakuna kufuta wala kubadilisha kimya kimya; marekebisho ni rekodi mpya.',
          en: "Every record is chained to the one before it — change a past record and the chain breaks right there. Nothing is deleted or silently edited; corrections are new records.",
        })}
      </p>

      <div className="rounded-2xl border border-plum/10 bg-white p-6 mb-5">
        <div className="flex flex-wrap items-center gap-3 justify-between">
          <div>
            <p className="text-sm font-semibold text-plum">{t(lang, { sw: 'Hali ya mnyororo', en: 'Chain status' })}</p>
            {tip && <p className="text-xs text-plum/45 font-mono mt-0.5">{t(lang, { sw: 'Ncha', en: 'Tip' })}: {shortCode(tip.hash)}</p>}
          </div>
          <div className="flex gap-2">
            <button onClick={runVerify} disabled={checking} className="rounded-lg bg-plum px-4 py-2 text-sm font-semibold text-white hover:bg-plum-dark disabled:opacity-50">
              {checking ? t(lang, { sw: 'Inakagua…', en: 'Verifying…' }) : t(lang, { sw: 'Thibitisha Uadilifu', en: 'Verify Integrity' })}
            </button>
            <button onClick={exportPdf} className="inline-flex items-center gap-1.5 rounded-lg border border-plum/15 px-4 py-2 text-sm font-semibold text-plum hover:bg-plum/5">
              <Download className="h-4 w-4" />
              {t(lang, { sw: 'Pakua Uthibitisho (PDF)', en: 'Download Proof (PDF)' })}
            </button>
          </div>
        </div>

        {verify && (
          <div className={`mt-4 rounded-xl border p-4 flex items-start gap-2.5 ${verify.ok ? 'border-lilac-deep/30 bg-lilac-pale' : 'border-red-300 bg-red-50'}`}>
            {verify.ok ? <ShieldCheck className="h-5 w-5 text-lilac-deep shrink-0" /> : <ShieldAlert className="h-5 w-5 text-red-600 shrink-0" />}
            <div className="text-sm text-plum/80">
              {verify.ok ? (
                <p>{t(lang, { sw: `Mnyororo mzima (rekodi ${verify.checked}) umethibitishwa — hakuna kubadilishwa.`, en: `The entire chain (${verify.checked} records) is verified — nothing has been altered.` })}</p>
              ) : (
                <p className="text-red-700">
                  {t(lang, { sw: `Tatizo limegunduliwa kwenye rekodi #${verify.brokenAtSeq}: ${verify.reason}`, en: `Tampering detected at record #${verify.brokenAtSeq}: ${verify.reason}` })}
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between mb-3">
        <h2 className="font-semibold text-plum">{t(lang, { sw: 'Mnyororo mzima wa rekodi', en: 'Full record chain' })}</h2>
        <button onClick={() => setShowCorrect((v) => !v)} className="inline-flex items-center gap-1.5 text-sm font-semibold text-lilac-deep hover:text-plum">
          <PenLine className="h-4 w-4" />
          {t(lang, { sw: 'Rekebisha rekodi', en: 'Correct a record' })}
        </button>
      </div>

      {showCorrect && (
        <form onSubmit={submitCorrection} className="rounded-2xl border border-plum/10 bg-white p-5 mb-5 space-y-3">
          <p className="text-xs text-plum/50">
            {t(lang, { sw: 'Marekebisho hayafuti rekodi ya awali — yote mawili yanabaki yanaonekana.', en: 'A correction never deletes the original — both stay visible.' })}
          </p>
          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-plum mb-1">{t(lang, { sw: 'Namba ya rekodi (#)', en: 'Record number (#)' })}</label>
              <input value={correctSeq} onChange={(e) => setCorrectSeq(e.target.value)} placeholder="3" className="w-full rounded-lg border border-plum/15 px-3 py-2 text-sm" />
              {errors.correctsSeq && <p className="mt-1 text-xs text-red-600">{errors.correctsSeq}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold text-plum mb-1">{t(lang, { sw: 'Kiasi sahihi (TZS)', en: 'Correct amount (TZS)' })}</label>
              <input value={correctAmount} onChange={(e) => setCorrectAmount(e.target.value)} type="number" className="w-full rounded-lg border border-plum/15 px-3 py-2 text-sm" />
              {errors.amount && <p className="mt-1 text-xs text-red-600">{errors.amount}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold text-plum mb-1">{t(lang, { sw: 'Sababu', en: 'Reason' })}</label>
              <input value={correctReason} onChange={(e) => setCorrectReason(e.target.value)} className="w-full rounded-lg border border-plum/15 px-3 py-2 text-sm" />
              {errors.reason && <p className="mt-1 text-xs text-red-600">{errors.reason}</p>}
            </div>
          </div>
          <button type="submit" className="rounded-lg bg-lilac-deep px-4 py-2 text-sm font-semibold text-white hover:bg-plum">
            {t(lang, { sw: 'Ongeza marekebisho', en: 'Add correction' })}
          </button>
        </form>
      )}

      <div className="space-y-2">
        {(entries ?? []).length === 0 && <p className="text-sm text-plum/40">{t(lang, { sw: 'Hakuna rekodi bado.', en: 'No records yet.' })}</p>}
        {[...(entries ?? [])].reverse().map((r) => (
          <div key={r.id} className="rounded-xl border border-plum/10 bg-white p-3.5 flex items-start gap-3">
            <Link2 className="h-4 w-4 text-plum/30 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="font-mono text-[11px] text-plum/45">#{r.seq} · {fmtDateTime(r.createdAt, lang)} · {shortCode(r.hash)}</p>
              {isSale(r.payload) && <p className="text-sm text-plum">{t(lang, { sw: 'Mauzo', en: 'Sale' })}: {r.payload.item} — {fmt(r.payload.amount)} TZS</p>}
              {isCorrection(r.payload) && (
                <p className="text-sm text-plum">
                  {t(lang, { sw: 'Marekebisho', en: 'Correction' })} #{r.payload.correctsSeq} → {r.payload.amount ? `${fmt(r.payload.amount)} TZS` : ''} ({r.payload.reason})
                </p>
              )}
              {isRegistration(r.payload) && <p className="text-sm text-plum">{t(lang, { sw: 'Usajili wa akaunti', en: 'Account registration' })}: {r.payload.name}</p>}
            </div>
          </div>
        ))}
      </div>

      {sales.length > 0 && (
        <p className="mt-6 text-xs text-plum/40">
          {t(lang, { sw: `Jumla ya mauzo yaliyorekodiwa: ${fmt(sales.reduce((s, e) => (isSale(e.payload) ? s + e.payload.amount : s), 0))} TZS kati ya rekodi ${sales.length}.`, en: `Total logged sales: ${fmt(sales.reduce((s, e) => (isSale(e.payload) ? s + e.payload.amount : s), 0))} TZS across ${sales.length} records.` })}
        </p>
      )}
    </div>
  );
}
