import { Camera, MessageCircle, Users, Home as HomeIcon, Video, ShoppingBag, type LucideIcon } from 'lucide-react';
import type { Platform } from '../types';
import type { Lang } from './i18n';
import { t } from './i18n';

// Note: lucide-react does not ship trademarked brand icons (Instagram,
// Facebook, TikTok, ...) — generic equivalents stand in for them.
export const PLATFORM_OPTS: { id: Platform; icon: LucideIcon; sw: string; en: string }[] = [
  { id: 'instagram', icon: Camera, sw: 'Instagram', en: 'Instagram' },
  { id: 'tiktok', icon: Video, sw: 'TikTok', en: 'TikTok' },
  { id: 'facebook', icon: Users, sw: 'Facebook', en: 'Facebook' },
  { id: 'whatsapp', icon: MessageCircle, sw: 'WhatsApp Business', en: 'WhatsApp Business' },
  { id: 'airbnb', icon: HomeIcon, sw: 'Airbnb / kupangisha nyumba', en: 'Airbnb / short-let hosting' },
  { id: 'content', icon: ShoppingBag, sw: 'Kutengeneza content (ubunifu)', en: 'Content creation' },
  { id: 'other', icon: ShoppingBag, sw: 'Nyingine', en: 'Other' },
];

export function platformLabel(lang: Lang, platform: Platform): string {
  const opt = PLATFORM_OPTS.find((o) => o.id === platform);
  return opt ? t(lang, opt) : platform;
}
