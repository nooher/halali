// sellerIdentity.ts — maps a seller's NIDA/TIN number to the synthetic email
// Supabase Auth requires. No live NIDA/TRA verification API exists, so this
// is a self-declared identifier at this stage — same trust model as a phone
// number, but a durable, meaningful identity key.
//
// Supabase Auth's server-side validator rejects a made-up domain with no DNS
// records at all (`email_address_invalid`) — it needs a domain whose apex
// actually resolves. laetoli.tz is real (it has live MX/SPF/DKIM records),
// so a subdomain of it passes even though no mail is ever sent there
// (mailer_autoconfirm is on for this project, so GoTrue never attempts
// delivery to this address).

import type { SellerIdType } from '../types';

const EMAIL_DOMAIN = 'sellers.laetoli.tz';

/** Normalize an ID number for consistent lookups: strip spaces/dashes, lowercase. */
export function normalizeIdNumber(idNumber: string): string {
  return idNumber.replace(/[\s-]+/g, '').toLowerCase();
}

/** Build the synthetic Supabase Auth email for a given NIDA/TIN identity. */
export function sellerEmail(idType: SellerIdType, idNumber: string): string {
  return `${idType}-${normalizeIdNumber(idNumber)}@${EMAIL_DOMAIN}`;
}

export function isValidNida(idNumber: string): boolean {
  return /^\d{20}$/.test(normalizeIdNumber(idNumber));
}

export function isValidTin(idNumber: string): boolean {
  return /^\d{9,10}$/.test(normalizeIdNumber(idNumber));
}
