// experts/halali/index.ts — Halali AI's core expert: a sovereign, curated
// Kiswahili+English knowledge base covering Tanzania's tax system broadly
// (TIN/VAT/PAYE/customs/objections/penalties/institutions/Zanzibar/etc, the
// same breadth as KODI360's Akili instance), PLUS deep digital-seller-specific
// content (Instagram/TikTok/WhatsApp/Airbnb/content creators — the TZS 4M
// threshold, platform registration, content-creator WHT, mobile-money
// evidence, Halali's own integrity model). A seller who came for the
// threshold question should also be able to ask about VAT, customs, or
// reporting a corrupt officer and get a real answer, not a dead end.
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
  // Digital-seller specific
  'instagram', 'tiktok', 'facebook', 'whatsapp', 'whatsapp business', 'airbnb', 'content creator',
  'mtandaoni', 'mauzo ya mtandaoni', 'duka la mtandaoni', 'mfanyabiashara wa mtandaoni', 'muuzaji wa mtandaoni',
  'milioni 4', 'tzs milioni 4', 'kiwango cha usajili', 'threshold', 'online seller', 'online business',
  'kodi ya pango', 'kupangisha', 'rental income', 'rent',
  'm-pesa', 'mpesa', 'tigo pesa', 'airtel money', 'pesa za simu', 'mobile money', 'ujumbe wa malipo',
  'ushahidi', 'evidence', 'proof of income', 'uthibitisho', 'mnyororo', 'hash', 'tampering', 'kubadilishwa',
  'sijasajili', 'sijajisajili', 'sina tin', 'nikikosa kusajili',
  'malipo ya chapa', 'brand payment', 'chapa inanilipa',
  // General Kiswahili tax vocabulary — TRA / tax administration broadly
  'kodi', 'ushuru', 'tra', 'mlipakodi', 'walipakodi', 'tin', 'nambari ya mlipakodi',
  'vat', 'ongezeko la thamani', 'makadirio', 'kodi ya makadirio', 'risiti', 'efd',
  'vfd', 'kifaa cha kielektroniki', 'pingamizi', 'malalamiko', 'rufaa', 'trab',
  'trat', 'tathmini', 'adhabu', 'faini', 'riba', 'kutolipa', 'kuchelewa kulipa',
  'paye', 'kodi ya mapato', 'mapato', 'forodha', 'ushuru wa forodha', 'brela',
  'leseni', 'usajili wa biashara', 'gepg', 'namba ya udhibiti', 'malipo ya kodi',
  'tamko la kodi', 'return', 'tathmini ya kodi', 'ukaguzi wa kodi', 'mkaguzi',
  'msamaha wa kodi', 'punguzo la kodi', 'stakabadhi', 'usajili', 'register', 'registration',
  'nikisajili', 'kujisajili', 'nida', 'presumptive', 'withholding', 'kodi ya zuio', 'wht',
  'stempu', 'stempu ya kodi', 'sdl', 'maendeleo ya ujuzi', 'cheti cha kodi', 'kutokuwa na deni',
  'kibali cha kodi', 'faida ya mtaji', 'kuuza kiwanja', 'kuuza nyumba', 'ukaguzi', 'mkaguzi wa kodi',
  'rushwa', 'takukuru', 'pccb', 'zanzibar', 'zrb', 'e invoicing', 'risiti za kielektroniki mtandaoni',
  'kufungwa akaunti', 'kukamata bidhaa', 'kutaifisha', 'digital service tax', 'kodi ya huduma za kidijitali',
  'penalty', 'adhabu',
  // English general
  'tax', 'taxes', 'taxpayer', 'value added tax', 'presumptive tax',
  'turnover tax', 'receipt', 'fiscal device', 'objection', 'appeal', 'assessment',
  'penalty', 'interest', 'income tax', 'customs', 'excise', 'duty',
  'business registration', 'licence', 'license', 'control number', 'tax return',
  'tax audit', 'auditor', 'tax exemption', 'tax relief', 'withholding tax',
  'e-filing', 'taxpayer portal', 'stamp duty', 'skills development levy', 'tax clearance',
  'clearance certificate', 'capital gains', 'capital gains tax', 'corruption', 'bribery',
  'whistleblower', 'zanzibar revenue', 'e-invoicing', 'account frozen', 'seizure', 'enforcement',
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
    id: 'vat-usajili',
    cues: ['vat', 'ongezeko la thamani', 'usajili wa vat', 'kiwango cha vat', 'value added tax', 'vat registration', '18%'],
    sw:
      'VAT (Kodi ya Ongezeko la Thamani):\n' +
      '• Kiwango cha kawaida cha VAT ni 18%.\n' +
      '• Usajili wa LAZIMA unatakiwa mauzo ya biashara yakizidi TZS milioni 200 kwa mwaka (Tanzania Bara) au milioni 100 (Zanzibar).\n' +
      '• Ukifikisha kiwango hicho, una siku 30 kujisajili VAT tangu tarehe uliyovuka kiwango.\n' +
      '• Biashara ndogo zaidi ya kiwango zinaweza kujisajili kwa hiari (voluntary registration).\n' +
      '• Hii ni tofauti na kiwango cha TZS milioni 4 cha usajili wa TIN kwa wauzaji wa mtandaoni — VAT ni hatua ya juu zaidi, ikija baadaye.',
    en:
      'VAT (Value Added Tax):\n' +
      '• The standard VAT rate is 18%.\n' +
      '• MANDATORY registration applies once annual taxable turnover exceeds TZS 200 million (Mainland) or TZS 100 million (Zanzibar).\n' +
      '• Once you cross that threshold you have 30 days to register from the date you first exceeded it.\n' +
      '• Smaller businesses below the threshold may register voluntarily.\n' +
      '• This is separate from — and comes well after — the TZS 4 million TIN-registration threshold for online sellers.',
    sources: [
      { label: 'The Value Added Tax Act (Tanzania)' },
      { label: 'TRA — Value Added Tax (VAT)', url: 'https://www.tra.go.tz/page/value-added-tax-vat' },
    ],
  },
  {
    id: 'pingamizi-rufaa',
    cues: ['pingamizi', 'malalamiko', 'rufaa', 'trab', 'trat', 'tathmini', 'objection', 'appeal', 'assessment', 'kupinga kodi', 'mapatano', 'mediation'],
    sw:
      'Pingamizi na Rufaa dhidi ya tathmini ya kodi:\n' +
      '• Ukipingana na tathmini ya TRA, wasilisha PINGAMIZI kwa Kamishna Mkuu ndani ya SIKU 30 tangu kupokea uamuzi, kwa maandishi na vielelezo.\n' +
      '• Pingamizi halitapokelewa mpaka ulipe kodi isiyobishaniwa AU THULUTHI MOJA (1/3) ya kodi iliyokadiriwa — kiwango kikubwa zaidi kati ya viwili hivyo.\n' +
      '• Ukikosa muda, unaweza kuomba nyongeza ya muda (hadi siku 30) — ombi liwasilishwe angalau siku 7 kabla ya ukomo.\n' +
      '• Ukikosa kukubaliana na uamuzi wa pingamizi, kata rufaa Bodi ya Rufaa za Kodi (TRAB), kisha Baraza la Rufaa za Kodi (TRAT), na hatimaye Mahakama ya Rufaa.\n' +
      '• MAPATANO (mediation): tangu Sheria ya Fedha 2021, unaweza kuomba mapatano na TRA badala ya njia ndefu ya mahakama.',
    en:
      'Objecting to and appealing a tax assessment:\n' +
      '• If you disagree with a TRA assessment, file a written Notice of Objection to the Commissioner General within 30 DAYS of receiving the decision, with supporting evidence.\n' +
      '• The objection is not admitted until you pay the undisputed tax OR ONE-THIRD (1/3) of the assessed tax, whichever is greater.\n' +
      '• Missed the deadline? You can request an extension (up to 30 more days) — apply at least 7 days before the deadline expires.\n' +
      '• If you disagree with the objection decision, appeal to the Tax Revenue Appeals Board (TRAB), then the Tax Revenue Appeals Tribunal (TRAT), and finally the Court of Appeal.\n' +
      '• MEDIATION: since the 2021 Finance Act you can request mediation with TRA instead of the long court route.',
    sources: [
      { label: 'Tax Administration Act, 2015 (R.E. 2019)' },
      { label: 'TRA — Objections & Appeals', url: 'https://www.tra.go.tz/page/objections-appeals' },
      { label: 'Tax Revenue Appeals Board (TRAB)', url: 'https://www.trab.go.tz' },
    ],
  },
  {
    id: 'adhabu-riba',
    cues: ['adhabu', 'faini', 'riba', 'kutolipa', 'kuchelewa', 'penalty', 'interest', 'late payment', 'kuchelewa kulipa'],
    sw:
      'Adhabu na riba kwa kuchelewa kulipa/kutamka kodi:\n' +
      '• Kutotamka (kuwasilisha return) au kutolipa kodi kwa wakati kunapelekea FAINI na RIBA juu ya kiasi kinachodaiwa.\n' +
      '• Riba huongezeka kila mwezi kadiri deni linavyoendelea — deni dogo linaweza kukua haraka.\n' +
      '• Kuwasilisha return kwa wakati hata kama huna uwezo wa kulipa mara moja ni bora zaidi ya kutowasilisha kabisa — unaweza kuomba mpango wa malipo (payment plan) na TRA.\n' +
      '• Rekodi safi na malipo ya wakati ndiyo njia rahisi zaidi ya kuepuka adhabu.',
    en:
      'Penalties and interest for late payment/filing:\n' +
      '• Failing to file a return or pay tax on time triggers PENALTIES and INTEREST on the amount owed.\n' +
      '• Interest accrues monthly on the outstanding balance — a small debt can grow quickly.\n' +
      '• Filing on time even if you can\'t pay in full immediately is better than not filing at all — you can request a payment plan with TRA.\n' +
      '• Clean records and on-time payment are the simplest way to avoid penalties.',
    sources: [{ label: 'Tax Administration Act, 2015 (R.E. 2019)' }],
  },
  {
    id: 'kodi-mapato-paye',
    cues: ['paye', 'kodi ya mapato', 'mshahara', 'income tax', 'employee tax', 'mapato ya ajira', 'kodi ya kampuni', 'corporate tax'],
    sw:
      'Kodi ya Mapato (Kampuni) na PAYE (Wafanyakazi):\n' +
      '• Kampuni zinalipa kodi ya mapato juu ya faida halisi (mapato − gharama halali), kwa kiwango cha kawaida cha ushirika.\n' +
      '• PAYE (Pay As You Earn) ni kodi ya mshahara inayokatwa na mwajiri moja kwa moja kutoka mshahara wa mfanyakazi kila mwezi.\n' +
      '• Mwajiri ndiye mwenye wajibu wa kukata na kuwasilisha PAYE TRA — mfanyakazi hahitaji kuwasilisha mwenyewe kwa kawaida.\n' +
      '• Ukiajiri mtu kukusaidia na duka lako la mtandaoni (mfano msaidizi wa kupakia bidhaa), unakuwa mwajiri na unapaswa kukata PAYE yake.',
    en:
      'Corporate Income Tax and PAYE (employees):\n' +
      '• Companies pay income tax on actual profit (income minus allowable expenses), at the standard corporate rate.\n' +
      '• PAYE (Pay As You Earn) is salary tax withheld directly by the employer each month.\n' +
      '• The employer is responsible for withholding and remitting PAYE to TRA — employees don\'t normally file it themselves.\n' +
      '• If you hire someone to help run your online business, you become an employer and must withhold their PAYE.',
    sources: [{ label: 'Income Tax Act (Tanzania)' }],
  },
  {
    id: 'forodha-ushuru',
    cues: ['forodha', 'ushuru wa forodha', 'customs', 'excise', 'duty', 'kuagiza bidhaa', 'import', 'export'],
    sw:
      'Ushuru wa Forodha na Bidhaa Maalum (Excise):\n' +
      '• Bidhaa zinazoingizwa nchini hutozwa ushuru wa forodha kulingana na Jedwali la Pamoja la Ushuru la Jumuiya ya Afrika Mashariki (EAC CET).\n' +
      '• Baadhi ya bidhaa (mfano vinywaji, sigara, mafuta) hutozwa ziada ya "excise duty" juu ya ushuru wa kawaida.\n' +
      '• Wauzaji wa mtandaoni wanaoagiza bidhaa nje ya nchi kuuza tena wanahitaji TIN na usajili maalum wa forodha (ASYCUDA) kabla ya kufanya biashara ya kimataifa.',
    en:
      'Customs Duty and Excise:\n' +
      '• Imported goods are taxed under the East African Community Common External Tariff (EAC CET).\n' +
      '• Certain goods (e.g. beverages, cigarettes, fuel) carry an additional excise duty on top of standard customs duty.\n' +
      '• Online sellers importing goods to resell need a TIN and a customs registration (ASYCUDA) before trading internationally.',
    sources: [{ label: 'East African Community Customs Management Act' }, { label: 'TRA — Customs & Excise' }],
  },
  {
    id: 'taasisi-husika',
    cues: ['brela', 'nida', 'tcra', 'leseni', 'usajili wa biashara', 'business registration', 'licence', 'taasisi', 'halmashauri'],
    sw:
      'Taasisi husika mbali na TRA:\n' +
      '• BRELA — usajili wa jina la biashara/kampuni (unahitajika kabla ya TIN kwa makampuni).\n' +
      '• NIDA — kitambulisho cha taifa, kinachohitajika kusajili TIN ya mtu binafsi.\n' +
      '• Halmashauri (Local Government Authority) — leseni ya biashara na kodi za huduma za mtaa, tofauti na kodi za TRA.\n' +
      '• TCRA — inasimamia mawasiliano na huduma za pesa za simu zinazotumika kulipia kodi.\n' +
      '• Zanzibar Revenue Board (ZRB) — inasimamia kodi za Zanzibar kwa baadhi ya maeneo yasiyo ya muungano, sambamba na TRA.',
    en:
      'Related institutions beyond TRA:\n' +
      '• BRELA — business/company name registration (required before a company can get a TIN).\n' +
      '• NIDA — national ID, required to register an individual TIN.\n' +
      '• Local Government Authority (Halmashauri) — business licence and local service levies, separate from TRA taxes.\n' +
      '• TCRA — regulates telecoms and the mobile-money rails used to pay taxes.\n' +
      '• Zanzibar Revenue Board (ZRB) — administers Zanzibar\'s non-union taxes alongside TRA.',
    sources: [
      { label: 'BRELA — Wakala wa Usajili wa Biashara', url: 'https://www.brela.go.tz' },
      { label: 'NIDA — Mamlaka ya Vitambulisho vya Taifa', url: 'https://www.nida.go.tz' },
      { label: 'TCRA — Mamlaka ya Mawasiliano Tanzania', url: 'https://www.tcra.go.tz' },
      { label: 'Zanzibar Revenue Board (ZRB)', url: 'https://www.zanrevenue.org' },
    ],
  },
  {
    id: 'huduma-kidijitali',
    cues: ['gepg', 'namba ya udhibiti', 'control number', 'taxpayer portal', 'huduma za kidijitali', 'e-filing', 'malipo ya kodi mtandaoni', 'app ya tra'],
    sw:
      'Huduma za kidijitali za TRA:\n' +
      '• Taxpayer Portal (taxpayerportal.tra.go.tz) — kuwasilisha tamko (return), kupata namba ya udhibiti (control number), kusimamia EFD/VFD, na kufuatilia marejesho ya kodi.\n' +
      '• Malipo hufanyika kupitia GePG (Serikali ya Mtandaoni ya Malipo) — benki, pesa za simu (M-Pesa/Tigo Pesa/Airtel Money), au wakala.\n' +
      '• "TRA Services" app (Google Play) inaruhusu huduma nyingi kufanyika kwa simu bila kuhitaji kompyuta.\n' +
      '• Digital Service Tax inatumika kwa makampuni ya kigeni yanayotoa huduma za kidijitali (mfano matangazo mtandaoni kama Facebook/Google Ads) kwa watumiaji Tanzania.',
    en:
      'TRA digital services:\n' +
      '• Taxpayer Portal (taxpayerportal.tra.go.tz) — file returns, generate a control number, manage EFD/VFD, and track refunds.\n' +
      '• Payments go through GePG (Government e-Payment Gateway) — bank, mobile money (M-Pesa/Tigo Pesa/Airtel Money), or an agent.\n' +
      '• The "TRA Services" app (Google Play) lets many services run entirely from a phone.\n' +
      '• Digital Service Tax applies to foreign companies providing digital services (e.g. online ads like Facebook/Google Ads) to users in Tanzania.',
    sources: [
      { label: 'TRA — Taxpayer Portal', url: 'https://taxpayerportal.tra.go.tz' },
      { label: 'GePG — Government e-Payment Gateway' },
      { label: 'TRA — Digital Service Tax', url: 'https://www.tra.go.tz/page/digital-service-tax' },
    ],
  },
  {
    id: 'stempu-stamp-duty',
    cues: ['stempu', 'stempu ya kodi', 'stamp duty', 'mkataba wa pango', 'nyaraka za kisheria'],
    sw:
      'Stempu ya Kodi (Stamp Duty):\n' +
      '• Hutozwa kwenye nyaraka fulani za kisheria (mfano mkataba wa pango, uhamisho wa mali) chini ya Sheria ya Stempu ya Kodi (Cap 189).\n' +
      '• Kwa mkataba wa kupanga (rental agreement), kiwango ni 1% ya kiasi cha pango la mwaka.\n' +
      '• Nyaraka lazima zipigwe muhuri (stamped) ndani ya siku 30 tangu kusainiwa — nyaraka isiyopigwa muhuri haikubaliki mahakamani wala usajili wa ardhi.\n' +
      '• Adhabu ya kutopiga muhuri kwa wakati: hadi 25% ya stempu inayodaiwa, au hadi mara 10 ya kiwango sahihi.',
    en:
      'Stamp Duty:\n' +
      '• Charged on certain legal instruments (e.g. rental agreements, property transfers) under the Stamp Duty Act (Cap 189).\n' +
      '• For a rental agreement, the rate is 1% of the annual rent amount.\n' +
      '• Instruments must be stamped within 30 days of signing — an unstamped document is not admissible in court or acceptable for land registration.\n' +
      '• Penalty for late stamping: up to 25% of the duty owed, or up to 10 times the correct duty.',
    sources: [{ label: 'TRA — Stamp Duty', url: 'https://www.tra.go.tz/page/stamp-duty' }, { label: 'Stamp Duty Act, Cap 189' }],
  },
  {
    id: 'sdl',
    cues: ['sdl', 'skills development levy', 'maendeleo ya ujuzi', 'ushuru wa ujuzi', 'kodi ya wafanyakazi kumi'],
    sw:
      'SDL (Skills and Development Levy):\n' +
      '• Ni kodi analipa MWAJIRI (si mfanyakazi) mwenye wafanyakazi 10 au zaidi.\n' +
      '• Kiwango ni asilimia ndogo ya jumla ya malipo ya mishahara (emoluments) kwa mwezi.\n' +
      '• Baadhi ya taasisi zimesamehewa: serikali, balozi, mashirika ya kidini/hisani yaliyosajiliwa, mashamba, na taasisi za elimu zilizosajiliwa.\n' +
      '• Mwajiri huwasilisha SDL pamoja na PAYE kila mwezi.',
    en:
      'SDL (Skills and Development Levy):\n' +
      '• Paid by the EMPLOYER (not the employee) with 10 or more employees.\n' +
      '• The rate is a small percentage of total monthly emoluments — verify the current year\'s exact rate against TRA\'s official table.\n' +
      '• Some entities are exempt: government, diplomatic missions, registered religious/charitable organizations, farms, and registered educational institutions.\n' +
      '• Employers remit SDL alongside PAYE each month.',
    sources: [{ label: 'TRA — Skills Development Levy (SDL)', url: 'https://www.tra.go.tz/page/skills-development-levy-sdl' }],
  },
  {
    id: 'cheti-cha-kodi',
    cues: ['cheti cha kodi', 'kutokuwa na deni', 'tax clearance', 'clearance certificate', 'kibali cha kodi'],
    sw:
      'Cheti cha Kutokuwa na Deni la Kodi (Tax Clearance Certificate):\n' +
      '• Kinathibitisha kuwa umetimiza wajibu wako wa kodi hadi tarehe fulani.\n' +
      '• Kinahitajika kwa: kuomba/kufanya upya leseni ya biashara, kushiriki zabuni za serikali, na taratibu nyingine za kiofisi.\n' +
      '• Omba kupitia mfumo wa IDRAS wa TRA baada ya kuhakikisha malipo na tamko zote za kodi ziko sawa.\n' +
      '• Ukiwa na deni la kodi lililobaki, cheti hakitatolewa mpaka ulipe au upange mpango wa malipo na TRA.',
    en:
      'Tax Clearance Certificate:\n' +
      '• Certifies that you have met your tax obligations up to a given date.\n' +
      '• Needed for: applying for/renewing a business licence, bidding on government tenders, and other official procedures.\n' +
      '• Apply through TRA\'s IDRAS system once all payments and returns are up to date.\n' +
      '• If you have outstanding tax debt, the certificate won\'t be issued until you pay or arrange a payment plan with TRA.',
    sources: [{ label: 'TRA — Starting a Business' }],
  },
  {
    id: 'kodi-faida-ya-mtaji',
    cues: ['faida ya mtaji', 'capital gains', 'capital gains tax', 'kuuza kiwanja', 'kuuza nyumba', 'kuuza hisa', 'niuze kiwanja', 'niuze nyumba'],
    sw:
      'Kodi ya Faida ya Mtaji (Capital Gains Tax):\n' +
      '• Si kodi tofauti — ni sehemu ya kodi ya mapato, inayotozwa faida unayopata ukiuza mali kama kiwanja, jengo, au hisa.\n' +
      '• Mkaazi: 10% ya faida halisi. Asiye mkaazi: hadi 30%.\n' +
      '• Hisa zilizoorodheshwa DSE zinazomilikiwa na mkaazi mara nyingi zimesamehewa.\n' +
      '• Wasilisha na ulipe kabla ya/wakati wa uhamisho wa umiliki — hii huhusiana moja kwa moja na stempu ya kodi kwenye hati ya uhamisho.',
    en:
      'Capital Gains Tax:\n' +
      '• Not a separate tax — it\'s part of income tax, charged on the gain from selling an asset like land, a building, or shares.\n' +
      '• Resident: 10% of the net gain. Non-resident: up to 30%.\n' +
      '• DSE-listed shares held by a resident are often exempt.\n' +
      '• Declare and pay before/at the point of ownership transfer — this ties directly to stamp duty on the transfer instrument.',
    sources: [{ label: 'TRA — Capital Gains Tax', url: 'https://www.tra.go.tz/page/capital-gains-tax' }, { label: 'Income Tax Act (Tanzania)' }],
  },
  {
    id: 'ukaguzi-wa-kodi',
    cues: ['ukaguzi wa kodi', 'mkaguzi wa kodi', 'tax audit', 'auditor', 'tra wananikagua'],
    sw:
      'Ukaguzi wa Kodi (Tax Audit):\n' +
      '• TRA ina haki ya kukagua kumbukumbu za biashara yako (mauzo, gharama, risiti za EFD/VFD) wakati wowote ndani ya muda uliowekwa kisheria.\n' +
      '• Andaa/hifadhi kumbukumbu safi za mauzo na matumizi kila wakati — ndiyo ulinzi wako mkubwa zaidi wakati wa ukaguzi. Rekodi ya Halali (Mauzo/Uthibitisho) ni sehemu nzuri ya kuanzia.\n' +
      '• Una haki ya kuona barua rasmi ya taarifa ya ukaguzi na kujua ni vipindi/miaka gani inakaguliwa.\n' +
      '• Ukitokea tathmini mpya baada ya ukaguzi na hukubaliani nayo, unaweza kuwasilisha pingamizi.',
    en:
      'Tax Audit:\n' +
      '• TRA has the right to examine your business records (sales, expenses, EFD/VFD receipts) within the legally set time limits.\n' +
      '• Keep clean sales and expense records at all times — that is your strongest protection during an audit. Halali\'s own record (Mauzo/Uthibitisho) is a good starting point.\n' +
      '• You have the right to a formal audit notice and to know which periods/years are being examined.\n' +
      '• If a new assessment follows the audit and you disagree, you can file an objection.',
    sources: [{ label: 'Tax Administration Act, 2015 (R.E. 2019)' }],
  },
  {
    id: 'kuripoti-rushwa',
    cues: ['rushwa', 'takukuru', 'pccb', 'whistleblower', 'corruption', 'bribery', 'afisa anaomba rushwa'],
    sw:
      'Kuripoti Rushwa ya Afisa wa Kodi:\n' +
      '• Rushwa katika ukusanyaji wa kodi ni kosa la jinai chini ya Sheria ya Kuzuia na Kupambana na Rushwa.\n' +
      '• Ripoti kwa TAKUKURU (PCCB) kupitia namba ya dharura 113, au tovuti/ofisi zao za mikoa.\n' +
      '• Sheria ya Ulinzi wa Watoa Taarifa na Mashahidi inakupa ulinzi ukitoa taarifa kwa nia njema.\n' +
      '• Huduma nyingi za TRA sasa ni za mtandaoni hasa ili kupunguza mwingiliano wa ana kwa ana unaoweza kusababisha rushwa.',
    en:
      'Reporting Bribery by a Tax Official:\n' +
      '• Bribery in tax collection is a criminal offence under the Prevention and Combating of Corruption Act.\n' +
      '• Report to PCCB (TAKUKURU) via the emergency line 113, or their website/regional offices.\n' +
      '• The Whistleblower and Witness Protection Act protects you when you report in good faith.\n' +
      '• Many TRA services are now online specifically to reduce face-to-face interactions that enable bribery.',
    sources: [
      { label: 'PCCB — Prevention and Combating of Corruption Bureau', ref: 'Emergency line 113' },
      { label: 'Whistleblower and Witness Protection Act (Tanzania)' },
    ],
  },
  {
    id: 'kodi-zanzibar',
    cues: ['zanzibar', 'zrb', 'kodi zanzibar', 'zanzibar revenue', 'tofauti tra na zrb'],
    sw:
      'Kodi Zanzibar: TRA na ZRB (Zanzibar Revenue Board)\n' +
      '• Tanzania ina "kodi za muungano" na "kodi zisizo za muungano" kwa mujibu wa Katiba.\n' +
      '• TRA inakusanya kodi za MUUNGANO kwa Zanzibar pia: kodi ya mapato na ushuru wa forodha.\n' +
      '• ZRB (sasa Zanzibar Revenue Authority) inakusanya kodi ZISIZO za muungano kwa Zanzibar: VAT, excise duty, na stempu ya kodi.\n' +
      '• Ukiwa na biashara pande zote mbili (Bara na Zanzibar), huenda ukahitaji kujisajili taasisi zote mbili.',
    en:
      'Zanzibar Taxes: TRA vs ZRB (Zanzibar Revenue Board)\n' +
      '• Tanzania has "union taxes" and "non-union taxes" per the Constitution.\n' +
      '• TRA collects UNION taxes for Zanzibar too: income tax and customs duty.\n' +
      '• ZRB (now Zanzibar Revenue Authority) collects NON-UNION taxes for Zanzibar: VAT, excise duty, and stamp duty.\n' +
      '• If you operate on both sides (Mainland and Zanzibar), you may need to register with both institutions.',
    sources: [{ label: 'Zanzibar Revenue Board (ZRB)', url: 'https://www.zanrevenue.org' }, { label: 'Constitution of the United Republic of Tanzania' }],
  },
  {
    id: 'e-invoicing',
    cues: ['e invoicing', 'e-invoicing', 'einvoicing', 'risiti za kielektroniki mtandaoni', 'kuripoti wa muda halisi', 'real time reporting'],
    sw:
      'E-Invoicing (Uripoti wa Kielektroniki wa Mauzo):\n' +
      '• Ni mfumo unaounganisha vifaa vya risiti (EFD/VFD) moja kwa moja na mifumo ya TRA kwa muda halisi (real-time), kupunguza uwezekano wa kuficha mauzo.\n' +
      '• Lengo: kupanua wigo wa kodi kwa kuhakikisha kila muamala unaripotiwa moja kwa moja bila kusubiri tamko la mwisho wa mwezi.\n' +
      '• Kwa mfanyabiashara, hii inamaanisha VFD/EFD yako lazima iwe na muunganiko sahihi wa mtandao mara kwa mara ili kutuma taarifa TRA.',
    en:
      'E-Invoicing (Real-Time Sales Reporting):\n' +
      '• A system that connects fiscal devices (EFD/VFD) directly to TRA in real time, reducing the ability to hide sales.\n' +
      '• Goal: widen the tax base by ensuring every transaction is reported immediately, not just at month-end filing.\n' +
      '• For a business, this means your VFD/EFD needs a reasonably reliable network connection to transmit data to TRA.',
    sources: [{ label: 'TRA — E-Fiscal Devices (EFD)', url: 'https://www.tra.go.tz/page/know-about-e-fiscal-devices-efd' }],
  },
  {
    id: 'utekelezaji-kufunga-akaunti',
    cues: ['kufungwa akaunti', 'akaunti kufungwa', 'kukamata bidhaa', 'kutaifisha', 'account frozen', 'seizure', 'enforcement'],
    sw:
      'TRA Imefunga Akaunti/Kukamata Bidhaa — Enforcement:\n' +
      '• TRA ina mamlaka kisheria ya kuchukua hatua za kulazimisha ulipaji wa kodi iliyokwisha kuwa "deni la kodi" lisilobishaniwa.\n' +
      '• Hatua hizi kwa kawaida huja BAADA ya taarifa/uamuzi wa awali — kama umepokea tathmini na hukupinga ndani ya siku 30, deni linakuwa la lazima kulipwa.\n' +
      '• Ukiona hatua imechukuliwa bila taarifa au kimakosa, wasiliana na TRA mara moja na uonyeshe uthibitisho (risiti za malipo, pingamizi lililowasilishwa).',
    en:
      'TRA Account Freeze/Seizure — Enforcement Action:\n' +
      '• TRA has legal authority to enforce collection of an undisputed tax debt: freezing bank accounts, seizing goods/property, or restricting licences.\n' +
      '• These actions normally follow an earlier notice/decision — if you received an assessment and didn\'t object within 30 days, the debt becomes enforceable.\n' +
      '• If action was taken without notice or in error, contact TRA immediately with evidence (payment receipts, a filed objection).',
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
  'Nimeelewa kuwa hili ni swali la kodi, lakini sina taarifa mahususi kuhusu hilo bado. ' +
  'Jaribu kuuliza kuhusu kiwango cha usajili, TIN, VAT, kodi ya makadirio, kodi ya zuio, EFD/VFD, PAYE, forodha, ' +
  'pingamizi na rufaa, stempu ya kodi, SDL, cheti cha kodi, faida ya mtaji, kodi Zanzibar, au ushahidi wa mapato — ' +
  'au wasiliana na TRA moja kwa moja kwa jibu sahihi.';
const NO_MATCH_EN =
  "I can tell this is a tax question, but I don't have specific information on that yet. " +
  'Try asking about the registration threshold, TIN, VAT, presumptive tax, withholding tax, EFD/VFD, PAYE, customs, ' +
  'objections and appeals, stamp duty, SDL, tax clearance, capital gains, Zanzibar taxes, or proof of income — ' +
  'or contact TRA directly for an authoritative answer.';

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
