import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Receipt, Clock, CheckCircle2, ClipboardPaste, PenLine } from 'lucide-react';
import { useLang, t, type Lang } from '../lib/i18n';
import { db, appendLedgerEntry, isSale, computeTotals } from '../lib/db';
import { saleSchema, fieldErrors } from '../lib/validation';
import { checkRateLimit } from '../lib/rate-limit';
import { syncPendingRecords } from '../lib/sync';
import { parseMomoMessage } from '../lib/momoParse';
import { PLATFORM_OPTS, platformLabel } from '../lib/platforms';
import { MODULE_NAMES } from '../lib/moduleNames';
import type { Platform } from '../types';

function fmt(n: number): string {
  return new Intl.NumberFormat('en-TZ').format(Math.round(n));
}

function fmtDateTime(ts: number, lang: Lang): string {
  return new Date(ts).toLocaleString(lang === 'sw' ? 'sw-TZ' : 'en-TZ', { dateStyle: 'medium', timeStyle: 'short' });
}

export default function Mauzo() {
  const { lang } = useLang();
  const [mode, setMode] = useState<'manual' | 'paste'>('manual');
  const [item, setItem] = useState('');
  const [amount, setAmount] = useState('');
  const [platform, setPlatform] = useState<Platform>('instagram');
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [momoText, setMomoText] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [limitMsg, setLimitMsg] = useState('');
  const [lastRef, setLastRef] = useState<{ seq: number; hash: string } | null>(null);

  const entries = useLiveQuery(() => db.ledger.orderBy('seq').reverse().limit(20).toArray(), []);
  const totals = useLiveQuery(() => computeTotals(new Date().setHours(0, 0, 0, 0)), []);

  function applyMomoParse() {
    const parsed = parseMomoMessage(momoText);
    if (parsed) {
      setAmount(String(parsed.amount));
      if (parsed.senderName) setBuyerName(parsed.senderName);
      if (parsed.senderPhone) setBuyerPhone(parsed.senderPhone.replace(/^255/, '0'));
      setMode('manual');
    } else {
      setErrors({ momo: t(lang, { sw: 'Sikuweza kusoma kiasi kwenye ujumbe huu. Jaza kwa mkono.', en: "Couldn't read an amount in that message. Fill it in manually." }) });
    }
  }

  async function issue(e: React.FormEvent) {
    e.preventDefault();
    setLimitMsg('');

    const parsed = saleSchema.safeParse({ item, amount, platform, buyerName, buyerPhone });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});

    const limit = checkRateLimit('submit', 'mauzo');
    if (!limit.allowed) {
      setLimitMsg(t(lang, {
        sw: `Umeongeza mauzo mengi mno kwa haraka. Subiri sekunde ${Math.ceil(limit.retryAfterMs / 1000)}.`,
        en: `Too many entries too fast. Wait ${Math.ceil(limit.retryAfterMs / 1000)}s.`,
      }));
      return;
    }

    const record = await appendLedgerEntry({
      kind: 'sale',
      item: parsed.data.item,
      amount: parsed.data.amount,
      platform: parsed.data.platform,
      buyerName: parsed.data.buyerName || undefined,
      buyerPhone: parsed.data.buyerPhone || undefined,
      source: momoText ? 'momo-paste' : 'manual',
    });
    setLastRef({ seq: record.seq, hash: record.hash });
    setItem('');
    setAmount('');
    setBuyerName('');
    setBuyerPhone('');
    setMomoText('');
    void syncPendingRecords();
  }

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10">
      <div className="flex items-center gap-3 mb-2">
        <div className="h-11 w-11 rounded-xl bg-lilac-deep flex items-center justify-center text-white">
          <Receipt className="h-6 w-6" />
        </div>
        <h1 className="font-bold text-2xl text-plum">{t(lang, MODULE_NAMES.mauzo)}</h1>
      </div>
      <p className="text-plum/60 mb-8 max-w-2xl">
        {t(lang, {
          sw: 'Andika mauzo yako moja kwa moja, au bandika ujumbe wa uthibitisho wa M-Pesa/Tigo Pesa/Airtel Money. Kila kiingizo kinaunganishwa kwa njia isiyobadilika — angalia Uthibitisho.',
          en: "Log a sale directly, or paste an M-Pesa/Tigo Pesa/Airtel Money confirmation text. Every entry is chained tamper-evidently — see Uthibitisho.",
        })}
      </p>

      <div className="grid lg:grid-cols-2 gap-8">
        <div>
          <div className="flex gap-2 mb-3">
            <button
              onClick={() => setMode('manual')}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-sm font-semibold ${mode === 'manual' ? 'border-lilac-deep bg-lilac-pale text-plum' : 'border-plum/15 text-plum/60'}`}
            >
              <PenLine className="h-4 w-4" />
              {t(lang, { sw: 'Andika mwenyewe', en: 'Enter manually' })}
            </button>
            <button
              onClick={() => setMode('paste')}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-sm font-semibold ${mode === 'paste' ? 'border-lilac-deep bg-lilac-pale text-plum' : 'border-plum/15 text-plum/60'}`}
            >
              <ClipboardPaste className="h-4 w-4" />
              {t(lang, { sw: 'Bandika ujumbe wa pesa', en: 'Paste money SMS' })}
            </button>
          </div>

          {mode === 'paste' ? (
            <div className="rounded-2xl border border-plum/10 bg-white p-6 space-y-3">
              <label className="block text-sm font-semibold text-plum mb-1.5">
                {t(lang, { sw: 'Bandika ujumbe wa M-Pesa/Tigo Pesa/Airtel Money', en: 'Paste the M-Pesa/Tigo Pesa/Airtel Money message' })}
              </label>
              <textarea
                value={momoText}
                onChange={(e) => setMomoText(e.target.value)}
                rows={5}
                placeholder="Umepokea Tshs20,000.00 kutoka JOHN MWITA 0712345678 tarehe 19/7/2026..."
                className="w-full rounded-lg border border-plum/15 px-3 py-2.5 text-sm font-mono"
              />
              {errors.momo && <p className="text-xs text-red-600">{errors.momo}</p>}
              <p className="text-xs text-plum/45">
                {t(lang, {
                  sw: 'Hii inasomwa kwenye simu yako pekee — hakuna kinachotumwa mtandaoni au kwenye ruhusa ya kusoma SMS.',
                  en: 'This is read on your device only — nothing is sent anywhere and no SMS-reading permission is used.',
                })}
              </p>
              <button
                type="button"
                onClick={applyMomoParse}
                className="w-full rounded-xl bg-lilac-deep px-4 py-2.5 font-semibold text-white hover:bg-plum"
              >
                {t(lang, { sw: 'Soma na jaza fomu', en: 'Read and fill form' })}
              </button>
            </div>
          ) : null}

          <form onSubmit={issue} className={`rounded-2xl border border-plum/10 bg-white p-6 space-y-4 ${mode === 'paste' ? 'mt-4' : ''}`}>
            <div>
              <label className="block text-sm font-semibold text-plum mb-1.5">{t(lang, { sw: 'Bidhaa/huduma', en: 'Item/service' })}</label>
              <input value={item} onChange={(e) => setItem(e.target.value)} required className="w-full rounded-lg border border-plum/15 px-3 py-2.5 text-sm" />
              {errors.item && <p className="mt-1 text-xs text-red-600">{errors.item}</p>}
            </div>
            <div>
              <label className="block text-sm font-semibold text-plum mb-1.5">{t(lang, { sw: 'Kiasi (TZS)', en: 'Amount (TZS)' })}</label>
              <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} required min={1} className="w-full rounded-lg border border-plum/15 px-3 py-2.5 text-sm" />
              {errors.amount && <p className="mt-1 text-xs text-red-600">{errors.amount}</p>}
            </div>
            <div>
              <label className="block text-sm font-semibold text-plum mb-1.5">{t(lang, { sw: 'Jukwaa', en: 'Platform' })}</label>
              <select value={platform} onChange={(e) => setPlatform(e.target.value as Platform)} className="w-full rounded-lg border border-plum/15 px-3 py-2.5 text-sm bg-white">
                {PLATFORM_OPTS.map((o) => (
                  <option key={o.id} value={o.id}>{t(lang, o)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-plum mb-1.5">{t(lang, { sw: 'Jina la mnunuaji (si lazima)', en: 'Buyer name (optional)' })}</label>
              <input value={buyerName} onChange={(e) => setBuyerName(e.target.value)} className="w-full rounded-lg border border-plum/15 px-3 py-2.5 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-plum mb-1.5">{t(lang, { sw: 'Namba ya mnunuaji (si lazima)', en: 'Buyer phone (optional)' })}</label>
              <input value={buyerPhone} onChange={(e) => setBuyerPhone(e.target.value)} className="w-full rounded-lg border border-plum/15 px-3 py-2.5 text-sm" />
              {errors.buyerPhone && <p className="mt-1 text-xs text-red-600">{errors.buyerPhone}</p>}
            </div>
            <button type="submit" className="w-full rounded-xl bg-lilac-deep px-4 py-3 font-semibold text-white hover:bg-plum">
              {t(lang, { sw: 'Rekodi mauzo', en: 'Log sale' })}
            </button>
            {limitMsg && <p className="text-sm text-gold">{limitMsg}</p>}
          </form>

          {lastRef && (
            <div className="mt-4 rounded-2xl border-2 border-dashed border-lilac-deep p-5 bg-lilac-pale text-center">
              <p className="text-xs text-plum/50">{t(lang, { sw: 'Imerekodiwa kwenye rekodi isiyobadilika', en: 'Recorded to the tamper-evident ledger' })}</p>
              <p className="font-mono font-bold text-sm text-plum mt-1">#{lastRef.seq} · {lastRef.hash.slice(0, 12)}…</p>
            </div>
          )}
        </div>

        <div>
          <div className="rounded-2xl bg-plum text-white p-5 mb-4">
            <p className="text-xs text-white/60">{t(lang, { sw: 'Jumla ya leo', en: "Today's total" })}</p>
            <p className="text-3xl font-extrabold mt-1">{fmt(totals?.total ?? 0)} TZS</p>
          </div>

          <h2 className="font-semibold text-plum mb-3">{t(lang, { sw: 'Rekodi za hivi karibuni', en: 'Recent entries' })}</h2>
          <div className="space-y-2">
            {(entries ?? []).filter((e) => isSale(e.payload)).length === 0 && (
              <p className="text-sm text-plum/40">{t(lang, { sw: 'Hakuna rekodi bado.', en: 'No entries yet.' })}</p>
            )}
            {(entries ?? []).map((r) => {
              if (!isSale(r.payload)) return null;
              const p = r.payload;
              return (
                <div key={r.id} className="rounded-xl border border-plum/10 bg-white p-3 flex items-center justify-between">
                  <div>
                    <p className="font-mono text-xs text-plum/50">#{r.seq} · {fmtDateTime(r.createdAt, lang)} · {platformLabel(lang, p.platform)}</p>
                    <p className="text-sm font-medium text-plum">{p.item}</p>
                    {p.buyerName && <p className="text-xs text-plum/45">{t(lang, { sw: 'Kutoka', en: 'From' })}: {p.buyerName}</p>}
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-plum">{fmt(p.amount)} TZS</p>
                    {r.synced ? (
                      <span className="inline-flex items-center gap-1 text-[11px] text-lilac-deep">
                        <CheckCircle2 className="h-3 w-3" /> {t(lang, { sw: 'imesawazishwa', en: 'synced' })}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] text-plum/45">
                        <Clock className="h-3 w-3" /> {t(lang, { sw: 'inasubiri', en: 'pending' })}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
