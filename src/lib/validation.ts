// validation.ts — Zod schemas for Halali's seller-facing forms.

import { z } from 'zod';
import { isValidNida, isValidTin } from './sellerIdentity';

export const PLATFORMS = ['instagram', 'tiktok', 'facebook', 'whatsapp', 'airbnb', 'content', 'other'] as const;

export const sellerSignUpSchema = z
  .object({
    idType: z.enum(['nida', 'tin']),
    idNumber: z.string().trim().min(1, { message: 'Andika namba ya NIDA au TIN' }),
    password: z.string().min(8, { message: 'Nenosiri liwe angalau herufi/tarakimu 8' }),
    confirmPassword: z.string(),
    name: z.string().trim().min(2, { message: 'Jina fupi mno' }).max(120),
    phone: z
      .string()
      .trim()
      .regex(/^0\d{9}$/, { message: 'Namba ya simu isiyo sahihi (mfano 0712345678)' }),
    platform: z.enum(PLATFORMS),
    handle: z.string().trim().min(1, { message: 'Andika jina la akaunti/duka lako mtandaoni' }).max(200),
  })
  .refine((v) => v.password === v.confirmPassword, { message: 'Manenosiri hayafanani', path: ['confirmPassword'] })
  .refine((v) => (v.idType === 'nida' ? isValidNida(v.idNumber) : isValidTin(v.idNumber)), {
    message: 'Namba si sahihi kwa aina uliyochagua (NIDA: tarakimu 20; TIN: tarakimu 9–10)',
    path: ['idNumber'],
  });

export type SellerSignUpInput = z.infer<typeof sellerSignUpSchema>;

export const sellerLoginSchema = z.object({
  idType: z.enum(['nida', 'tin']),
  idNumber: z.string().trim().min(1, { message: 'Andika namba ya NIDA au TIN' }),
  password: z.string().min(1, { message: 'Andika nenosiri' }),
});

export type SellerLoginInput = z.infer<typeof sellerLoginSchema>;

export const saleSchema = z.object({
  item: z.string().trim().min(1, { message: 'Andika bidhaa/huduma' }).max(200),
  amount: z.coerce.number().positive({ message: 'Kiasi lazima kiwe zaidi ya sifuri' }).max(1_000_000_000),
  platform: z.enum(PLATFORMS),
  buyerName: z.string().trim().max(200).optional().or(z.literal('')),
  buyerPhone: z
    .string()
    .trim()
    .regex(/^0\d{9}$/, { message: 'Namba ya simu isiyo sahihi' })
    .optional()
    .or(z.literal('')),
});

export type SaleInput = z.infer<typeof saleSchema>;

export const correctionSchema = z.object({
  correctsSeq: z.number().int().positive(),
  reason: z.string().trim().min(3, { message: 'Eleza kwa ufupi kwa nini unarekebisha' }).max(300),
  amount: z.coerce.number().positive({ message: 'Kiasi lazima kiwe zaidi ya sifuri' }).max(1_000_000_000),
});

export type CorrectionInput = z.infer<typeof correctionSchema>;

/** Flatten a ZodError into a { field: message } map for form display. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.') || '_root';
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
