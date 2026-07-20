import { useState } from 'react';
import { Calculator, ExternalLink } from 'lucide-react';
import { useLang, t } from '../lib/i18n';
import { MODULE_NAMES } from '../lib/moduleNames';
import {
  classifyTurnover,
  formatTZS,
  DIGITAL_SELLER_THRESHOLD_TZS,
  PRESUMPTIVE_CEILING_TZS,
  VAT_MANDATORY_TZS,
  CONTENT_CREATOR_WHT_RATE,
  RENT_WHT_RATE,
} from '../lib/threshold';

export default function Kadirio() {
  const { lang } = useLang();
  const [annual, setAnnual] = useState('');
  const [isCreatorPaid, setIsCreatorPaid] = useState(false);
  const [isAirbnb, setIsAirbnb] = useState(false);

  const annualNum = Number(annual) || 0;
  const status = annualNum > 0 ? classifyTurnover(annualNum) : null;

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10">
      <div className="flex items-center gap-3 mb-2">
        <div className="h-11 w-11 rounded-xl bg-lilac-deep flex items-center justify-center text-white">
          <Calculator className="h-6 w-6" />
        </div>
        <h1 className="font-bold text-2xl text-plum">{t(lang, MODULE_NAMES.kadirio)}</h1>
      </div>
      <p className="text-plum/60 mb-8 max-w-2xl">
        {t(lang, {
          sw: 'Elewa kwa lugha rahisi unachodaiwa — na kwa nini — bila kusoma sheria nzima ya kodi.',
          en: "Understand what you owe — and why — in plain language, without reading the whole tax code.",
        })}
      </p>

      <div className="rounded-2xl border border-plum/10 bg-white p-6 space-y-4">
        <div>
          <label className="block text-sm font-semibold text-plum mb-1.5">{t(lang, { sw: 'Mapato yako ya mwaka (TZS)', en: 'Your annual income (TZS)' })}</label>
          <input
            type="number"
            value={annual}
            onChange={(e) => setAnnual(e.target.value)}
            min={0}
            placeholder="6000000"
            className="w-full rounded-lg border border-plum/15 px-3 py-2.5 text-sm"
          />
        </div>
        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-2 text-sm text-plum/80">
            <input type="checkbox" checked={isCreatorPaid} onChange={(e) => setIsCreatorPaid(e.target.checked)} className="h-4 w-4 accent-lilac-deep" />
            {t(lang, { sw: 'Nalipwa moja kwa moja na chapa/jukwaa kwa content (si mauzo ya bidhaa)', en: 'I get paid directly by a brand/platform for content (not product sales)' })}
          </label>
          <label className="flex items-center gap-2 text-sm text-plum/80">
            <input type="checkbox" checked={isAirbnb} onChange={(e) => setIsAirbnb(e.target.checked)} className="h-4 w-4 accent-lilac-deep" />
            {t(lang, { sw: 'Napangisha nyumba/chumba (Airbnb au sawa)', en: 'I rent out a home/room (Airbnb or similar)' })}
          </label>
        </div>
      </div>

      {status && (
        <div className="mt-5 space-y-4">
          <div className="rounded-2xl bg-plum text-white p-5">
            <p className="text-xs text-white/60">{t(lang, { sw: 'Kadirio la mwaka ulioingiza', en: 'Annual figure entered' })}</p>
            <p className="text-2xl font-extrabold mt-1">{formatTZS(status.annualTurnover)}</p>
          </div>

          <div className="rounded-2xl border border-plum/10 bg-white p-5 space-y-3 text-sm text-plum/80 leading-relaxed">
            <p className="font-bold text-plum">{t(lang, { sw: 'Kodi ya msingi kwa mauzo', en: 'Base tax on sales' })}</p>
            {status.band === 'below' && (
              <p>{t(lang, {
                sw: `Chini ya ${formatTZS(DIGITAL_SELLER_THRESHOLD_TZS)} — bado hulazimiki kujisajili wala kulipa kodi ya biashara kwa sasa.`,
                en: `Below ${formatTZS(DIGITAL_SELLER_THRESHOLD_TZS)} — you're not yet required to register or pay business tax.`,
              })}</p>
            )}
            {status.band === 'register-presumptive' && (
              <p>{t(lang, {
                sw: `Kati ya ${formatTZS(DIGITAL_SELLER_THRESHOLD_TZS)} na ${formatTZS(PRESUMPTIVE_CEILING_TZS)} — unalipa kodi ya makadirio ` +
                  '(kiwango kidogo cha fasta kulingana na bendi ya mauzo yako, si asilimia ya faida). Bendi na kiwango sahihi cha mwaka huu viko kwenye jedwali rasmi la TRA — angalia Zana na Sera.',
                en: `Between ${formatTZS(DIGITAL_SELLER_THRESHOLD_TZS)} and ${formatTZS(PRESUMPTIVE_CEILING_TZS)} — you pay presumptive tax ` +
                  "(a small fixed amount set by your turnover band, not a percentage of profit). This year's exact band/rate is in TRA's official table — see Toolkit.",
              })}</p>
            )}
            {status.band === 'presumptive-to-vat-voluntary' && (
              <p>{t(lang, {
                sw: `Umepita ${formatTZS(PRESUMPTIVE_CEILING_TZS)} — sasa unalipa kodi ya kawaida ya mapato kwa faida halisi (mapato − gharama halali), si kiwango cha fasta tena.`,
                en: `You've passed ${formatTZS(PRESUMPTIVE_CEILING_TZS)} — you now pay standard income tax on actual profit (income minus allowable expenses), not a flat presumptive amount.`,
              })}</p>
            )}
            {status.band === 'vat-mandatory' && (
              <p>{t(lang, {
                sw: `Umepita ${formatTZS(VAT_MANDATORY_TZS)} — VAT (18%) ni ya lazima juu ya kodi ya kawaida ya mapato.`,
                en: `You've passed ${formatTZS(VAT_MANDATORY_TZS)} — VAT (18%) is mandatory on top of standard income tax.`,
              })}</p>
            )}
          </div>

          {isCreatorPaid && (
            <div className="rounded-2xl border border-gold/40 bg-gold/10 p-5 text-sm text-plum/80 leading-relaxed">
              <p className="font-bold text-plum mb-1.5">{t(lang, { sw: 'Kodi ya zuio kwa malipo ya content', en: 'Withholding on content payments' })}</p>
              <p>{t(lang, {
                sw: `Malipo yanayokulipwa moja kwa moja na chapa/jukwaa kwa ajili ya content yanakatwa ${(CONTENT_CREATOR_WHT_RATE * 100).toFixed(0)}% kama kodi ya zuio kabla haujalipwa — mlipaji ndiye anayewasilisha TRA. Hii ni tofauti na mauzo ya bidhaa, ambayo huingia kwenye jumla ya mauzo yako hapo juu.`,
                en: `Payments made directly to you by a brand/platform for content have ${(CONTENT_CREATOR_WHT_RATE * 100).toFixed(0)}% withheld as tax before you're paid — the payer remits it to TRA. This is separate from product sales, which count toward your turnover above.`,
              })}</p>
            </div>
          )}

          {isAirbnb && (
            <div className="rounded-2xl border border-gold/40 bg-gold/10 p-5 text-sm text-plum/80 leading-relaxed">
              <p className="font-bold text-plum mb-1.5">{t(lang, { sw: 'Kodi ya kupangisha', en: 'Rental income tax' })}</p>
              <p>{t(lang, {
                sw: `Ukipangishwa na kampuni/wakala rasmi, hukatwa ${(RENT_WHT_RATE * 100).toFixed(0)}% kama kodi ya zuio, mara nyingi ikiwa kodi ya mwisho ukiwa mkaazi na kupangisha si biashara yako kuu. Ukilipwa moja kwa moja na wageni binafsi (bila mpatanishi anayekata), unatakiwa kutamka mapato hayo mwenyewe.`,
                en: `If a company/formal agent books you, ${(RENT_WHT_RATE * 100).toFixed(0)}% is withheld as tax, often final if you're a resident and hosting isn't your main business. If paid directly by individual guests (no withholding intermediary), you're responsible for declaring that income yourself.`,
              })}</p>
            </div>
          )}

          <a
            href="https://www.tra.go.tz/images/uploads/pages/TAXES_AND_DUTIES_AT_A_GLANCE_2025_2026.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm text-plum/60 hover:text-plum underline decoration-dotted"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            {t(lang, { sw: 'Angalia jedwali rasmi la TRA la viwango vya mwaka huu', en: "See TRA's official rate table for this year" })}
          </a>

          <p className="text-xs text-plum/40">
            {t(lang, {
              sw: 'Haya ni maelezo ya jumla kwa elimu tu — SI ushauri rasmi wa kodi. Kwa uamuzi mahususi, wasiliana na TRA au mshauri wa kodi aliyesajiliwa.',
              en: 'This is general information for education only — NOT formal tax advice. For specific decisions, consult TRA or a registered tax consultant.',
            })}
          </p>
        </div>
      )}
    </div>
  );
}
