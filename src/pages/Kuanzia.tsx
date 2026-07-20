import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, ArrowRight, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useLang, t } from '../lib/i18n';
import { MODULE_NAMES } from '../lib/moduleNames';
import { classifyTurnover, formatTZS, DIGITAL_SELLER_THRESHOLD_TZS, type ThresholdBand } from '../lib/threshold';
import { PLATFORM_OPTS } from '../lib/platforms';
import type { Platform } from '../types';

function bandCopy(band: ThresholdBand, lang: 'sw' | 'en'): { title: string; body: string; tone: 'ok' | 'warn' | 'alert' } {
  const copy: Record<ThresholdBand, { sw: string; en: string; swBody: string; enBody: string; tone: 'ok' | 'warn' | 'alert' }> = {
    below: {
      sw: 'Bado hujafikia kiwango cha lazima',
      en: "You're below the mandatory threshold",
      swBody:
        `Mapato yako ya mwaka yanaonekana chini ya ${formatTZS(DIGITAL_SELLER_THRESHOLD_TZS)}, hivyo TRA bado hawakulazimishi kujisajili. ` +
        'Lakini endelea kutunza kumbukumbu safi — ukikaribia kiwango, Halali itakujulisha.',
      enBody:
        `Your annual income looks like it's below ${formatTZS(DIGITAL_SELLER_THRESHOLD_TZS)}, so TRA doesn't yet require you to register. ` +
        "Keep clean records anyway — Halali will flag it once you're close to the line.",
      tone: 'ok',
    },
    'register-presumptive': {
      sw: 'Unatakiwa kujisajili sasa',
      en: 'You need to register now',
      swBody:
        `Umevuka ${formatTZS(DIGITAL_SELLER_THRESHOLD_TZS)} kwa mwaka — kwa mujibu wa tangazo la TRA la Agosti 2025, ` +
        'wauzaji wa mtandaoni (Instagram, TikTok, WhatsApp Business, Facebook, Airbnb, content creators) walio juu ya kiwango hiki LAZIMA wapate TIN. ' +
        'Uko kwenye wigo wa kodi ya makadirio (presumptive) — angalia Kadirio kwa maelezo zaidi.',
      enBody:
        `You've crossed ${formatTZS(DIGITAL_SELLER_THRESHOLD_TZS)} per year — per TRA's August 2025 notice, ` +
        'online sellers (Instagram, TikTok, WhatsApp Business, Facebook, Airbnb, content creators) above this line MUST get a TIN. ' +
        "You're in the presumptive-tax range — see Kadirio for details.",
      tone: 'warn',
    },
    'presumptive-to-vat-voluntary': {
      sw: 'Umepita kodi ya makadirio',
      en: "You've outgrown presumptive tax",
      swBody:
        'Mapato yako yamepita kiwango cha kodi ya makadirio (TZS milioni 100) — sasa unalipa kodi ya kawaida ya mapato kwa faida halisi, ' +
        'na unaweza kujisajili VAT kwa hiari kabla ya kufikia kiwango cha lazima.',
      enBody:
        "Your income has outgrown presumptive tax (TZS 100 million) — you're now on standard income tax on actual profit, " +
        'and can register for VAT voluntarily before hitting the mandatory threshold.',
      tone: 'warn',
    },
    'vat-mandatory': {
      sw: 'Usajili wa VAT ni wa lazima',
      en: 'VAT registration is mandatory',
      swBody:
        'Umevuka TZS milioni 200 kwa mwaka — VAT (18%) ni ya lazima. Una siku 30 tangu ulipovuka kiwango kujisajili VAT.',
      enBody:
        "You've crossed TZS 200 million per year — VAT (18%) registration is mandatory. You have 30 days from the date you crossed to register.",
      tone: 'alert',
    },
  };
  const c = copy[band];
  return { title: t(lang, { sw: c.sw, en: c.en }), body: t(lang, { sw: c.swBody, en: c.enBody }), tone: c.tone };
}

export default function Kuanzia() {
  const { lang } = useLang();
  const [platforms, setPlatforms] = useState<Set<Platform>>(new Set());
  const [monthly, setMonthly] = useState('');
  const [result, setResult] = useState<ReturnType<typeof classifyTurnover> | null>(null);

  function togglePlatform(p: Platform) {
    setPlatforms((prev) => {
      const next = new Set(prev);
      if (next.has(p)) next.delete(p);
      else next.add(p);
      return next;
    });
  }

  function check(e: React.FormEvent) {
    e.preventDefault();
    const monthlyNum = Number(monthly) || 0;
    setResult(classifyTurnover(monthlyNum * 12));
  }

  const copy = result ? bandCopy(result.band, lang) : null;
  const toneStyles: Record<'ok' | 'warn' | 'alert', string> = {
    ok: 'border-lilac-deep/30 bg-lilac-pale',
    warn: 'border-gold/40 bg-gold/10',
    alert: 'border-red-300 bg-red-50',
  };

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10">
      <div className="flex items-center gap-3 mb-2">
        <div className="h-11 w-11 rounded-xl bg-lilac-deep flex items-center justify-center text-white">
          <ShoppingBag className="h-6 w-6" />
        </div>
        <h1 className="font-bold text-2xl text-plum">{t(lang, MODULE_NAMES.kuanzia)}</h1>
      </div>
      <p className="text-plum/60 mb-8 max-w-2xl">
        {t(lang, {
          sw: 'TRA sasa inataka wauzaji wa mtandaoni wanaopita TZS milioni 4 kwa mwaka wajisajili. Jibu maswali mawili tujue hali yako.',
          en: 'TRA now requires online sellers earning over TZS 4 million a year to register. Answer two questions to find out where you stand.',
        })}
      </p>

      <form onSubmit={check} className="rounded-2xl border border-plum/10 bg-white p-6 space-y-6">
        <div>
          <label className="block text-sm font-semibold text-plum mb-2.5">
            {t(lang, { sw: 'Unauza wapi? (chagua zote zinazohusika)', en: 'Where do you sell? (select all that apply)' })}
          </label>
          <div className="grid sm:grid-cols-2 gap-2.5">
            {PLATFORM_OPTS.map((opt) => {
              const Icon = opt.icon;
              const active = platforms.has(opt.id);
              return (
                <button
                  type="button"
                  key={opt.id}
                  onClick={() => togglePlatform(opt.id)}
                  className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-3 text-sm font-medium transition-colors ${
                    active ? 'border-lilac-deep bg-lilac-pale text-plum' : 'border-plum/15 text-plum/70 hover:bg-plum/5'
                  }`}
                >
                  <Icon className="h-4.5 w-4.5" />
                  {t(lang, opt)}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-plum mb-1.5">
            {t(lang, { sw: 'Mapato yako ya kawaida kwa mwezi (TZS)', en: 'Your typical monthly income (TZS)' })}
          </label>
          <input
            type="number"
            value={monthly}
            onChange={(e) => setMonthly(e.target.value)}
            min={0}
            placeholder="500000"
            className="w-full rounded-lg border border-plum/15 px-3 py-2.5 text-sm"
          />
          <p className="mt-1.5 text-xs text-plum/45">
            {t(lang, {
              sw: 'Kadirio tu — hakuna data inayotumwa popote. Halali itahesabu wastani wa mwaka.',
              en: "Just an estimate — nothing is sent anywhere. Halali will work out the annual figure.",
            })}
          </p>
        </div>

        <button type="submit" className="w-full rounded-xl bg-lilac-deep px-4 py-3 font-semibold text-white hover:bg-plum">
          {t(lang, { sw: 'Angalia hali yangu', en: 'Check my status' })}
        </button>
      </form>

      {result && copy && (
        <div className={`mt-5 rounded-2xl border p-5 ${toneStyles[copy.tone]}`}>
          <div className="flex items-start gap-3">
            {copy.tone === 'ok' ? (
              <CheckCircle2 className="h-5 w-5 text-lilac-deep shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="h-5 w-5 text-gold shrink-0 mt-0.5" />
            )}
            <div>
              <p className="font-bold text-plum">{copy.title}</p>
              <p className="mt-1.5 text-sm text-plum/75 leading-relaxed">{copy.body}</p>
              <p className="mt-2 text-xs text-plum/50">
                {t(lang, { sw: 'Kadirio la mwaka', en: 'Estimated annual income' })}: {formatTZS(result.annualTurnover)}
              </p>
              {result.band !== 'below' && (
                <Link
                  to="/usajili"
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-plum px-4 py-2 text-sm font-semibold text-white hover:bg-plum-dark"
                >
                  {t(lang, { sw: 'Anza usajili', en: 'Start registration' })}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
