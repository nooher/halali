// types.ts — shared domain types for Halali.

export type Platform = 'instagram' | 'tiktok' | 'facebook' | 'whatsapp' | 'airbnb' | 'content' | 'other';

export type SellerIdType = 'nida' | 'tin';

export interface SellerProfile {
  id: string;
  idType: SellerIdType;
  idNumber: string;
  name: string;
  phone: string;
  platform: Platform;
  handle: string;
  created: string;
}
