// index.ts — Halali AI's public API. Sovereign, offline, deterministic — no
// external LLM, no network required.

import { createAkili, createAkiliSession } from './router';
import type { Akili } from './router';
import { halaliExpert } from './experts/halali';
import { jumlaExpert } from './experts/jumla';
import type { AkiliAnswer, AkiliQuery, DomainExpert } from './types';

export const defaultExperts: DomainExpert[] = [halaliExpert, jumlaExpert];

export const akili: Akili = createAkili(defaultExperts);

export function askAkili(q: AkiliQuery | string): Promise<AkiliAnswer> {
  return akili.ask(q);
}

export { createAkili, createAkiliSession };
export type { Akili, AkiliExchange, AkiliSession } from './router';
export { halaliExpert } from './experts/halali';
export { jumlaExpert } from './experts/jumla';
export * from './types';
