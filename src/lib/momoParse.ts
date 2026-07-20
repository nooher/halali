// momoParse.ts — best-effort parser for pasted mobile-money confirmation
// text (M-Pesa, Tigo Pesa, Airtel Money — Tanzania's Swahili-language SMS
// formats). Runs entirely on-device: no background SMS-reading permission,
// no bank API, just "paste the text you already have" — keeps this
// Play-Store-safe and privacy-clean while still saving the seller from
// typing the amount twice.

export interface ParsedMomo {
  amount: number;
  senderName?: string;
  senderPhone?: string;
  confidence: 'high' | 'low';
}

const AMOUNT_RE = /(?:tshs?|tzs)\.?\s?([\d,]+(?:\.\d{1,2})?)/i;
const NAME_RE = /kutoka\s+([A-Z][A-Za-z'.\s]{2,40}?)(?=\s+(?:0\d{9}|255\d{9}|tarehe|,|\.|$))/i;
const PHONE_RE = /\b(0\d{9}|255\d{9})\b/;

/** Parse a pasted mobile-money confirmation message. Returns null if no amount is found at all. */
export function parseMomoMessage(raw: string): ParsedMomo | null {
  const text = raw.trim();
  if (!text) return null;

  const amountMatch = text.match(AMOUNT_RE);
  if (!amountMatch) return null;

  const amount = Number(amountMatch[1].replace(/,/g, ''));
  if (!Number.isFinite(amount) || amount <= 0) return null;

  const nameMatch = text.match(NAME_RE);
  const phoneMatch = text.match(PHONE_RE);

  const looksLikeConfirmation = /umepokea|received|confirmed|imethibitishwa/i.test(text);

  return {
    amount,
    senderName: nameMatch?.[1]?.trim(),
    senderPhone: phoneMatch?.[1],
    confidence: looksLikeConfirmation && (nameMatch || phoneMatch) ? 'high' : 'low',
  };
}
