// experts/halali/index.ts — Halali AI's core expert: a sovereign, curated
// Kiswahili+English knowledge base for Tanzania's digital sellers (Instagram,
// TikTok, Facebook, WhatsApp Business, Airbnb hosts, content creators).
// Pure/deterministic TS — no external LLM, no network, works fully offline.
// NOT tax advice; every answer points to TRA or a registered tax consultant.

import type { AkiliAnswer, AkiliConfidence, AkiliQuery, AkiliSource, DomainExpert } from '../../types';

const STRIP = /[^\p{L}\p{N}']+/gu;
const norm = (s: string): string =>
  (s ?? '').toLowerCase().normalize('NFKC').replace(STRIP, ' ').replace(/\s+/g, ' ').trim();

function hasCue(hay: string, cue: string): boolean {
  return ` ${hay} `.includes(` ${cue} `) || hay === cue;
}

function cueScore(text: string, cues: string[], cap = 0.92): number {
  const n = norm(text);
  if (!n) return 0;
  const seen = new Set<string>();
  for (const c of cues) {
    if (hasCue(n, c)) seen.add(c);
    if (seen.size >= 3) break;
  }
  const hits = seen.size;
  if (hits === 0) return 0;
  return Math.min(cap, 0.32 + hits * 0.23);
}

const HALALI_CUES = [
  'instagram', 'tiktok', 'facebook', 'whatsapp', 'whatsapp business', 'airbnb', 'content creator',
  'mtandaoni', 'mauzo ya mtandaoni', 'duka la mtandaoni', 'mfanyabiashara wa mtandaoni', 'muuzaji wa mtandaoni',
  'milioni 4', 'tzs milioni 4', 'kiwango cha usajili', 'threshold', 'online seller', 'online business',
  'tin', 'nida', 'usajili', 'register', 'registration', 'nikisajili', 'kujisajili',
  'kodi ya makadirio', 'presumptive', 'vat', 'ongezeko la thamani',
  'kodi ya zuio', 'withholding', 'wht', 'content', 'ubunifu', 'malipo ya chapa', 'brand payment',
  'kodi ya pango', 'kupangisha', 'rental income', 'rent',
  'm-pesa', 'mpesa', 'tigo pesa', 'airtel money', 'pesa za simu', 'mobile money', 'ujumbe wa malipo',
  'ushahidi', 'evidence', 'proof of income', 'uthibitisho', 'mnyororo', 'hash', 'tampering', 'kubadilishwa',
  'efd', 'vfd', 'risiti', 'receipt', 'digital service tax', 'kodi ya huduma za kidijitali',
  'sijasajili', 'sijajisajili', 'sina tin', 'adhabu', 'penalty', 'nikikosa kusajili',
];

interface KBEntry {
  id: string;
  cues: string[];
  sw: string;
  en?: string;
  sources: AkiliSource[];
}

const KB: KBEntry[] = [
  {
    id: 'kiwango-usajili',
    cues: ['milioni 4', 'tzs milioni 4', 'kiwango cha usajili', 'threshold', 'lini nasajili', 'ni lini', 'nasajili lini', 'when register', 'mnauza kiasi gani'],
    sw:
      'Kiwango cha kujisajili kwa wauzaji wa mtandaoni:\n' +
      '• Kwa mujibu wa tangazo la TRA la Agosti 2025, mtu yeyote anayeuza kupitia Instagram, TikTok, Facebook, WhatsApp Business, ' +
      'Airbnb (kupangisha), au kutengeneza content, na mapato yake ya mwaka yanazidi TZS milioni 4, LAZIMA apate TIN na kujisajili kodi.\n' +
      '• Chini ya TZS milioni 4 kwa mwaka — bado hulazimiki, lakini kutunza kumbukumbu safi kutoka mwanzo kunakusaidia kujua ' +
      'ni lini utafikia kiwango hicho.\n' +
      '• Tumia Kuanzia kwenye Halali kuangalia hali yako sasa hivi.',
    en:
      'Registration threshold for online sellers:\n' +
      '• Per TRA\'s August 2025 notice, anyone selling via Instagram, TikTok, Facebook, WhatsApp Business, Airbnb (hosting), ' +
      'or content creation, earning over TZS 4 million a year, MUST get a TIN and register for tax.\n' +
      '• Below TZS 4 million a year — not yet required, but keeping clean records from the start helps you know when you\'ll cross it.\n' +
      '• Use Halali\'s Kuanzia screen to check your status right now.',
    sources: [{ label: 'TRA — public notice, August 2025 (online sellers/digital economy)' }, { label: 'Halali — Kuanzia' }],
  },
  {
    id: 'usajili-mtandaoni',
    cues: ['tin', 'nida', 'usajili', 'register', 'registration', 'nikisajili', 'kujisajili', 'jinsi ya kusajili'],
    sw:
      'Kujisajili ukiwa muuzaji wa mtandaoni:\n' +
      '• Mtu binafsi: unahitaji NIDA (kitambulisho cha taifa) kupata TIN.\n' +
      '• Ukiwa na biashara iliyosajiliwa BRELA: tumia TIN ya kampuni badala yake.\n' +
      '• Tofauti na duka la kawaida, hapa unaandika "jukwaa" (Instagram/TikTok/WhatsApp/Airbnb/content) na "handle"/jina la akaunti ' +
      'badala ya anwani ya duka — Halali\'s Usajili imeundwa kwa hilo hasa.\n' +
      '• Halali inakusaidia kujiandaa tu — usajili rasmi unakamilika TRA Taxpayer Portal au kwa mtoa huduma wa VFD aliyeidhinishwa.',
    en:
      'Registering as an online seller:\n' +
      '• Individual: you need a NIDA (national ID) to get a TIN.\n' +
      '• If you have a BRELA-registered business: use the company TIN instead.\n' +
      '• Unlike a physical shop, here you record your "platform" (Instagram/TikTok/WhatsApp/Airbnb/content) and account handle ' +
      'instead of a shop address — Halali\'s Usajili is built for exactly that.\n' +
      '• Halali only helps you prepare — official registration is completed on TRA\'s Taxpayer Portal or with a certified VFD provider.',
    sources: [
      { label: 'TRA — Taxpayer Portal', url: 'https://taxpayerportal.tra.go.tz' },
      { label: 'Halali — Usajili' },
    ],
  },
  {
    id: 'kodi-makadirio-mtandaoni',
    cues: ['kodi ya makadirio', 'presumptive', 'ninadaiwa nini', 'nalipa kiasi gani', 'what do i owe'],
    sw:
      'Kodi ya makadirio kwa muuzaji wa mtandaoni:\n' +
      '• Ukiwa kati ya TZS milioni 4 na milioni 100 kwa mwaka, unalipa kiwango kidogo cha fasta kinachotegemea bendi ya mauzo yako, ' +
      'si asilimia ya faida.\n' +
      '• Bendi na viwango sahihi vya mwaka huu viko kwenye jedwali rasmi la TRA (Taxes and Duties at a Glance) — angalia Zana na Sera.\n' +
      '• Ukipita milioni 100, unahamia kodi ya kawaida ya mapato kwa faida halisi. Tumia Kadirio kwenye Halali kuona hali yako.',
    en:
      'Presumptive tax for online sellers:\n' +
      '• Between TZS 4 million and 100 million a year, you pay a small fixed amount based on your turnover band, not a percentage of profit.\n' +
      '• This year\'s exact bands/rates are in TRA\'s official table (Taxes and Duties at a Glance) — see Toolkit.\n' +
      '• Above TZS 100 million, you move to standard income tax on actual profit. Use Halali\'s Kadirio to see where you stand.',
    sources: [
      { label: 'Income Tax Act (Tanzania), Third Schedule' },
      { label: 'TRA — Taxes and Duties at a Glance', url: 'https://www.tra.go.tz/images/uploads/pages/TAXES_AND_DUTIES_AT_A_GLANCE_2025_2026.pdf' },
      { label: 'Halali — Kadirio' },
    ],
  },
  {
    id: 'wht-content-creator',
    cues: ['kodi ya zuio', 'withholding', 'wht', 'content', 'ubunifu', 'malipo ya chapa', 'brand payment', 'chapa inanilipa'],
    sw:
      'Kodi ya zuio kwenye malipo ya content:\n' +
      '• Chapa/jukwaa linalokulipa moja kwa moja kwa ajili ya content (si mauzo ya bidhaa) linatakiwa kukata 5% kama kodi ya zuio ' +
      'kabla ya kukulipa, na kuiwasilisha TRA.\n' +
      '• Hii ni tofauti na mauzo ya kawaida ya bidhaa/huduma, ambayo huhesabiwa kwenye mauzo yako ya jumla (Mauzo).\n' +
      '• Ukiwa na aina zote mbili za mapato (mauzo + malipo ya content), zote mbili zinahitaji kutunzwa kumbukumbu tofauti.',
    en:
      'Withholding tax on content payments:\n' +
      '• A brand/platform paying you directly for content (not product sales) must withhold 5% before paying you, and remit it to TRA.\n' +
      '• This is separate from ordinary product/service sales, which count toward your overall turnover (Mauzo).\n' +
      '• If you have both income types (sales + content payments), keep records of both separately.',
    sources: [{ label: 'TRA — Digital Service Tax', url: 'https://www.tra.go.tz/page/digital-service-tax' }, { label: 'Halali — Kadirio' }],
  },
  {
    id: 'kodi-airbnb',
    cues: ['airbnb', 'kodi ya pango', 'kupangisha', 'rental income', 'rent', 'napangisha nyumba', 'napangisha chumba'],
    sw:
      'Kodi kwa Airbnb / kupangisha:\n' +
      '• Ukipangishwa na kampuni/wakala rasmi (mfano jukwaa linaloratibu malipo kama biashara), 10% hukatwa kama kodi ya zuio — ' +
      'mara nyingi ikiwa kodi ya mwisho kwa mkaazi ambaye kupangisha si biashara yake kuu.\n' +
      '• Ukilipwa moja kwa moja na wageni binafsi bila mpatanishi anayekata kodi, wewe mwenyewe unawajibika kutamka mapato hayo.\n' +
      '• Mkataba wowote wa muda mrefu wa kupanga unahitaji stempu ya kodi (1% ya kodi ya mwaka).',
    en:
      'Tax on Airbnb / short-let hosting:\n' +
      '• If booked through a formal company/agent, 10% is withheld as tax — often final for a resident where hosting isn\'t the main business.\n' +
      '• If paid directly by individual guests with no withholding intermediary, you are responsible for declaring that income yourself.\n' +
      '• Any longer-term rental agreement needs stamp duty (1% of annual rent).',
    sources: [{ label: 'TRA — Withholding Tax', url: 'https://www.tra.go.tz/page/withholding-tax' }, { label: 'Halali — Kadirio' }],
  },
  {
    id: 'ushahidi-pesa-simu',
    cues: ['m-pesa', 'mpesa', 'tigo pesa', 'airtel money', 'pesa za simu', 'mobile money', 'ujumbe wa malipo', 'ushahidi', 'evidence'],
    sw:
      'Je, ujumbe wa M-Pesa/Tigo Pesa/Airtel Money ni ushahidi wa kutosha?\n' +
      '• Ni kianzio kizuri cha kumbukumbu, lakini si risiti rasmi ya kodi. Bandika ujumbe kwenye Mauzo — Halali itasoma kiasi na ' +
      'kukirekodi kwenye mnyororo usiobadilika, lakini bado unahitaji kuandika bidhaa/huduma iliyouzwa.\n' +
      '• Ukishafikia kiwango cha usajili, kila mauzo yanatakiwa kupata risiti ya kielektroniki halisi (EFD/VFD) — angalia Zana na Sera.\n' +
      '• Rekodi ya Halali (Uthibitisho) ni nzuri kama "proof of income" kwa mikopo/visa, lakini sio mbadala wa risiti ya TRA.',
    en:
      'Is a mobile-money confirmation good enough evidence?\n' +
      '• It\'s a good starting record, but not a formal tax receipt. Paste it into Mauzo — Halali reads the amount and logs it to ' +
      'the tamper-evident chain, but you still need to note what was sold.\n' +
      '• Once you cross the registration threshold, every sale needs a real electronic receipt (EFD/VFD) — see Toolkit.\n' +
      '• Halali\'s record (Uthibitisho) is a good "proof of income" for loans/visas, but it is not a substitute for a TRA receipt.',
    sources: [{ label: 'Halali — Mauzo' }, { label: 'Halali — Uthibitisho' }],
  },
  {
    id: 'efd-vfd-mtandaoni',
    cues: ['efd', 'vfd', 'risiti', 'receipt', 'kifaa cha kielektroniki'],
    sw:
      'EFD/VFD ukiwa muuzaji wa mtandaoni:\n' +
      '• Ukishasajiliwa kodi, kila mauzo yanapaswa kupata risiti ya kielektroniki halali kisheria.\n' +
      '• Hauitaji kununua mashine ya EFD (zaidi ya TZS milioni 2) — VFD (Virtual Fiscal Device) ni programu inayotumika kwenye ' +
      'simu/kompyuta, kutolewa na watoa huduma walioidhinishwa na TRA.\n' +
      '• Halali SI VFD — ni maandalizi na kumbukumbu. Angalia Zana na Sera kwa orodha ya watoa huduma wa VFD walioidhinishwa.',
    en:
      'EFD/VFD as an online seller:\n' +
      '• Once registered for tax, every sale needs a legally valid electronic receipt.\n' +
      '• You don\'t need to buy an EFD machine (over TZS 2 million) — a VFD (Virtual Fiscal Device) is phone/computer software ' +
      'from a TRA-approved provider.\n' +
      '• Halali is NOT a VFD — it\'s preparation and record-keeping. See Toolkit for a list of approved VFD providers.',
    sources: [{ label: 'TRA — EFD/VFD Suppliers', url: 'https://www.tra.go.tz/page/efd-vfd-suppliers' }],
  },
  {
    id: 'sijasajili-adhabu',
    cues: ['sijasajili', 'sijajisajili', 'sina tin', 'adhabu', 'penalty', 'nikikosa kusajili', 'nikichelewa'],
    sw:
      'Nikiwa sijajisajili licha ya kuvuka kiwango:\n' +
      '• TRA ina mamlaka ya kuchukua hatua za kisheria dhidi ya mfanyabiashara asiye na TIN anayefanya biashara juu ya kiwango.\n' +
      '• Kujisajili mapema, hata ukiwa umeshachelewa, ni bora zaidi kuliko kusubiri ukaguzi — TRA imekuwa ikitoa vipindi vya neema ' +
      '(grace period) kwa wauzaji wa mtandaoni.\n' +
      '• Halali inakusaidia kuanza sasa — Kuanzia na Usajili viko tayari kukusaidia.',
    en:
      'If I haven\'t registered despite crossing the threshold:\n' +
      '• TRA has legal authority to act against a business operating above the threshold without a TIN.\n' +
      '• Registering now, even late, is better than waiting for an audit — TRA has offered grace periods for online sellers before.\n' +
      '• Halali is here to help you start now — Kuanzia and Usajili are ready.',
    sources: [{ label: 'Tax Administration Act, 2015 (R.E. 2019)' }],
  },
  {
    id: 'uadilifu-halali',
    cues: ['mnyororo', 'hash', 'tampering', 'kubadilishwa', 'uadilifu', 'uthibitisho', 'proof of income', 'jinsi halali inavyofanya kazi'],
    sw:
      'Jinsi uadilifu wa Halali unavyofanya kazi:\n' +
      '• Kila rekodi (mauzo, marekebisho, usajili) inaunganishwa kwa "hash" na rekodi iliyotangulia — ukibadilisha rekodi ya zamani, ' +
      'mnyororo unavunjika kuanzia hapo, na Uthibitisho itaonyesha hilo wazi.\n' +
      '• Hakuna kufuta wala kubadilisha kimya kimya — ukikosea, unaongeza "marekebisho" kama rekodi mpya; ya awali inabaki inaonekana.\n' +
      '• Hii inathibitisha kuwa rekodi haijabadilishwa kimya tangu iliporekodiwa — SI muhuri rasmi wa serikali.',
    en:
      'How Halali\'s integrity guarantee works:\n' +
      '• Every record (sale, correction, registration) is linked by a hash to the one before it — change a past record and the ' +
      'chain breaks from that point on, which Uthibitisho will show clearly.\n' +
      '• Nothing is deleted or silently edited — a mistake becomes a new "correction" record; the original stays visible.\n' +
      '• This proves a record has not been silently altered since it was created — it is NOT a government-certified seal.',
    sources: [{ label: 'Halali — Uthibitisho' }],
  },
];

const DISCLAIMER_SW =
  'Kumbuka: haya ni maelezo ya jumla kwa elimu tu — SI ushauri rasmi wa kodi. ' +
  'Kwa uamuzi mahususi, wasiliana na TRA au mshauri wa kodi aliyesajiliwa.';
const DISCLAIMER_EN =
  'Note: this is general information for education only — NOT formal tax advice. ' +
  'For specific decisions, consult TRA or a registered tax consultant.';

function tokens(s: string): string[] {
  return norm(s).split(' ').filter(Boolean);
}

function score(entry: KBEntry, qTokens: string[], qNorm: string): number {
  let s = 0;
  for (const c of entry.cues) {
    if (hasCue(qNorm, c)) s += 2;
    else if (qTokens.includes(c)) s += 1;
  }
  return s;
}

function bestEntry(text: string): { entry: KBEntry; score: number } | null {
  const qNorm = norm(text);
  const qTokens = tokens(text);
  let best: KBEntry | null = null;
  let bestScore = 0;
  for (const e of KB) {
    const s = score(e, qTokens, qNorm);
    if (s > bestScore) {
      best = e;
      bestScore = s;
    }
  }
  return best ? { entry: best, score: bestScore } : null;
}

const NO_MATCH_SW =
  'Nimeelewa kuwa hili ni swali la kodi ya mauzo ya mtandaoni, lakini sina taarifa mahususi kuhusu hilo bado. ' +
  'Jaribu kuuliza kuhusu kiwango cha usajili, TIN, kodi ya makadirio, kodi ya zuio, EFD/VFD, au ushahidi wa mapato.';
const NO_MATCH_EN =
  "I can tell this is an online-seller tax question, but I don't have specific information on that yet. " +
  'Try asking about the registration threshold, TIN, presumptive tax, withholding tax, EFD/VFD, or proof of income.';

export const halaliExpert: DomainExpert = {
  id: 'halali-msingi',
  domain: 'halali',
  label: 'Halali',

  match(q: AkiliQuery): number {
    return cueScore(q.text ?? '', HALALI_CUES);
  },

  answer(q: AkiliQuery): AkiliAnswer {
    const best = bestEntry(q.text ?? '');

    if (!best) {
      return {
        domain: 'halali',
        expert: halaliExpert.id,
        text: { sw: `${NO_MATCH_SW}\n\n${DISCLAIMER_SW}`, en: `${NO_MATCH_EN}\n\n${DISCLAIMER_EN}` },
        confidence: 'low',
        sources: [{ label: 'Halali AI', ref: 'Laetoli · Halali' }],
        data: { entry: 'no-match', score: 0 },
      };
    }

    const { entry, score: s } = best;
    const confidence: AkiliConfidence = s >= 4 ? 'high' : s >= 2 ? 'medium' : 'low';

    const sw = `${entry.sw}\n\n${DISCLAIMER_SW}`;
    const en = entry.en ? `${entry.en}\n\n${DISCLAIMER_EN}` : undefined;

    return {
      domain: 'halali',
      expert: halaliExpert.id,
      text: en ? { sw, en } : { sw },
      confidence,
      sources: [...entry.sources, { label: 'Halali AI', ref: 'Laetoli · Halali' }],
      data: { entry: entry.id, score: s },
    };
  },
};

export default halaliExpert;
