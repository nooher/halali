// experts/jumla/index.ts — the general / about / fallback expert for Halali
// AI. A small sovereign KB: greetings, "what can you do", and a graceful
// catch-all. Scores low (~0.05) so it only wins when halali doesn't match.

import type { AkiliAnswer, AkiliQuery, DomainExpert } from '../../types';

const norm = (s: string) => s.toLowerCase().trim();

const RX_GREETING =
  /\b(habari|jambo|salama|salamu|mambo|shikamoo|hujambo|hello|hi|hey|niaje|vipi)\b/i;
const RX_ABOUT =
  /\b(halali ni nini|wewe ni nani|unaweza nini|unaweza kufanya nini|what can you do|who are you|nisaidie|help|msaada)\b/i;

function reply(sw: string, en: string, confidence: AkiliAnswer['confidence']): AkiliAnswer {
  return {
    domain: 'jumla',
    expert: jumlaExpert.id,
    text: { sw, en },
    confidence,
    sources: [{ label: 'Halali AI' }],
  };
}

const ABOUT_SW =
  'Mimi ni Halali AI — msaidizi wa kodi anayefanya kazi bila mtandao (sovereign, bila LLM ya nje), ' +
  'anayejua kodi ya Tanzania kwa upana, si tu kwa wauzaji wa mtandaoni. Ninaweza kukusaidia na:\n' +
  '• Kiwango cha TZS milioni 4 na usajili wa TIN/NIDA kwa Instagram, TikTok, WhatsApp Business, Facebook, Airbnb, na content creators\n' +
  '• Kodi ya makadirio, VAT, PAYE, forodha, na kodi ya zuio (WHT)\n' +
  '• EFD/VFD, risiti za kielektroniki, na e-invoicing\n' +
  '• Pingamizi na rufaa, adhabu na riba, stempu ya kodi, SDL, cheti cha kodi, faida ya mtaji\n' +
  '• Taasisi husika (BRELA/NIDA/TCRA), kodi Zanzibar, na kuripoti rushwa\n' +
  '• Ushahidi wa mapato kupitia pesa za simu, na jinsi mnyororo wa Halali unavyozuia kubadilishwa kwa rekodi\n' +
  'Niulize chochote kuhusu kodi — ya biashara yako ya mtandaoni au kwa ujumla.';

const ABOUT_EN =
  'I am Halali AI — a tax assistant that runs fully offline (no external LLM), and knows Tanzanian tax ' +
  'broadly, not just for online sellers. I can help with:\n' +
  '• The TZS 4 million threshold and TIN/NIDA registration for Instagram, TikTok, WhatsApp Business, Facebook, Airbnb, and content creators\n' +
  '• Presumptive tax, VAT, PAYE, customs, and withholding tax (WHT)\n' +
  '• EFD/VFD, electronic receipts, and e-invoicing\n' +
  '• Objections and appeals, penalties and interest, stamp duty, SDL, tax clearance, capital gains\n' +
  '• Related institutions (BRELA/NIDA/TCRA), Zanzibar taxes, and reporting corruption\n' +
  '• Proof of income via mobile money, and how Halali\'s chain prevents records being altered\n' +
  'Ask me anything about tax — for your online business, or in general.';

export const jumlaExpert: DomainExpert = {
  id: 'jumla-halali',
  domain: 'jumla',
  label: 'Jumla',

  match(q: AkiliQuery): number {
    const text = q.text ?? '';
    if (!text.trim()) return 0.05;
    if (RX_GREETING.test(text)) return 0.6;
    if (RX_ABOUT.test(text)) return 0.55;
    return 0.05;
  },

  answer(q: AkiliQuery): AkiliAnswer {
    const text = q.text ?? '';
    const low = norm(text);

    if (RX_GREETING.test(low)) {
      return reply(
        'Habari! Mimi ni Halali AI. Niulize kuhusu kiwango cha usajili, TIN, kodi ya makadirio, au VFD/EFD.',
        'Hello! I am Halali AI. Ask me about the registration threshold, TIN, presumptive tax, or VFD/EFD.',
        'high',
      );
    }

    if (RX_ABOUT.test(low)) {
      return reply(ABOUT_SW, ABOUT_EN, 'high');
    }

    return reply(
      'Samahani, sijaelewa vizuri. Jaribu kuuliza kuhusu kiwango cha usajili, TIN, kodi ya makadirio, kodi ya zuio, au EFD/VFD kwa maneno tofauti.',
      'Sorry, I did not quite understand. Try asking about the registration threshold, TIN, presumptive tax, withholding tax, or EFD/VFD, phrased differently.',
      'low',
    );
  },
};

export default jumlaExpert;
