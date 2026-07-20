// types.ts — Halali AI's contract. Same architecture as Laetoli's shared
// Akili engine (see nooher/akili) and its KODI360 vendoring: every expert is
// pure, deterministic TS — no external LLM, no network — so the assistant
// works fully offline on a seller's phone, and every answer is auditable
// back to a fixed, readable source entry.

export type AkiliLang = 'sw' | 'en';

export type AkiliDomain =
  | 'halali' // digital-seller tax compliance
  | 'jumla'; // general / about / fallback

export type AkiliConfidence = 'high' | 'medium' | 'low';

export interface AkiliQuery {
  text: string;
  lang?: AkiliLang;
  context?: Record<string, unknown>;
}

export interface AkiliBias {
  domain: AkiliDomain;
  boost: number;
  floor: number;
}

export interface AkiliSource {
  label: string;
  ref?: string;
  url?: string;
}

export interface AkiliAnswer {
  domain: AkiliDomain;
  expert: string;
  text: { sw: string; en?: string };
  confidence: AkiliConfidence;
  sources?: AkiliSource[];
  data?: unknown;
}

export interface DomainExpert {
  id: string;
  domain: AkiliDomain;
  label: string;
  match(q: AkiliQuery): number;
  answer(q: AkiliQuery): AkiliAnswer | Promise<AkiliAnswer>;
}
