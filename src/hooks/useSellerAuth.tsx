// useSellerAuth.tsx — accounts for digital sellers, identified by NIDA (an
// individual) or TIN (a business). Uses Supabase Auth via a synthetic email
// derived from the ID (Supabase Auth itself is email/phone-based). No live
// NIDA/TRA verification API exists — see src/lib/sellerIdentity.ts.

import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { supabase, isConfigured } from '../lib/supabase';
import { checkRateLimit } from '../lib/rate-limit';
import { sellerEmail } from '../lib/sellerIdentity';
import { appendLedgerEntry } from '../lib/db';
import type { SellerProfile, SellerIdType, Platform } from '../types';

export interface SignUpInput {
  idType: SellerIdType;
  idNumber: string;
  password: string;
  name: string;
  phone: string;
  platform: Platform;
  handle: string;
}

interface SellerAuthContextType {
  seller: SellerProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  signUp: (input: SignUpInput) => Promise<void>;
  login: (idType: SellerIdType, idNumber: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const SellerAuthContext = createContext<SellerAuthContextType>({
  seller: null,
  isLoading: true,
  isAuthenticated: false,
  signUp: async () => {},
  login: async () => {},
  logout: async () => {},
});

export function useSellerAuth() {
  return useContext(SellerAuthContext);
}

// Local/offline-only mode (no Supabase configured) has no server session to
// rehydrate from, so the seller profile is mirrored to localStorage — without
// this, a page reload would lose the in-memory session and bounce every
// protected route back to Usajili, breaking the app's offline-first promise.
const LOCAL_SELLER_KEY = 'halali.local-seller';

function readLocalSeller(): SellerProfile | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LOCAL_SELLER_KEY);
    return raw ? (JSON.parse(raw) as SellerProfile) : null;
  } catch {
    return null;
  }
}

function writeLocalSeller(profile: SellerProfile): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(LOCAL_SELLER_KEY, JSON.stringify(profile));
}

function toProfile(userId: string, row: {
  id_type: SellerIdType; id_number: string; name: string; phone: string; platform: Platform; handle: string; created_at: string;
}): SellerProfile {
  return {
    id: userId,
    idType: row.id_type,
    idNumber: row.id_number,
    name: row.name,
    phone: row.phone,
    platform: row.platform,
    handle: row.handle,
    created: row.created_at,
  };
}

async function loadSellerProfile(userId: string): Promise<SellerProfile | null> {
  const { data } = await supabase.from('seller_profiles').select('*').eq('id', userId).single();
  if (!data) return null;
  return toProfile(userId, data);
}

export function SellerAuthProvider({ children }: { children: ReactNode }) {
  const [seller, setSeller] = useState<SellerProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!isConfigured()) {
      setSeller(readLocalSeller());
      setIsLoading(false);
      return;
    }

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.user) {
        const profile = await loadSellerProfile(session.user.id);
        if (profile) setSeller(profile);
      }
      setIsLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        const profile = await loadSellerProfile(session.user.id);
        setSeller(profile);
      } else {
        setSeller(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const signUp = useCallback(async (input: SignUpInput) => {
    const limit = checkRateLimit('submit', input.idNumber);
    if (!limit.allowed) {
      throw new Error(`Umejaribu mara nyingi mno. Jaribu tena baada ya sekunde ${Math.ceil(limit.retryAfterMs / 1000)}.`);
    }

    // Registration is recorded to the local hash-chained ledger regardless of
    // connectivity — it's part of the same tamper-evident trail as sales.
    await appendLedgerEntry({
      kind: 'registration',
      idType: input.idType,
      idNumber: input.idNumber.replace(/[\s-]+/g, ''),
      name: input.name,
      phone: input.phone,
      platform: input.platform,
      handle: input.handle,
    });

    if (!isConfigured()) {
      const profile: SellerProfile = {
        id: 'local',
        idType: input.idType,
        idNumber: input.idNumber,
        name: input.name,
        phone: input.phone,
        platform: input.platform,
        handle: input.handle,
        created: new Date().toISOString(),
      };
      writeLocalSeller(profile);
      setSeller(profile);
      return;
    }

    const email = sellerEmail(input.idType, input.idNumber);
    const { data, error } = await supabase.auth.signUp({ email, password: input.password });
    if (error) {
      if (/already registered|already exists/i.test(error.message)) {
        throw new Error(
          input.idType === 'nida'
            ? 'Namba hii ya NIDA tayari imesajiliwa. Jaribu kuingia (login) badala ya kujisajili upya.'
            : 'TIN hii tayari imesajiliwa. Jaribu kuingia (login) badala ya kujisajili upya.',
        );
      }
      throw new Error(error.message);
    }
    if (!data.user) throw new Error('Usajili haujakamilika. Jaribu tena.');

    const { error: profileError } = await supabase.from('seller_profiles').insert({
      id: data.user.id,
      id_type: input.idType,
      id_number: input.idNumber.replace(/[\s-]+/g, ''),
      name: input.name,
      phone: input.phone,
      platform: input.platform,
      handle: input.handle,
    });
    if (profileError) throw new Error(profileError.message);

    setSeller({
      id: data.user.id,
      idType: input.idType,
      idNumber: input.idNumber,
      name: input.name,
      phone: input.phone,
      platform: input.platform,
      handle: input.handle,
      created: new Date().toISOString(),
    });
  }, []);

  const login = useCallback(async (idType: SellerIdType, idNumber: string, password: string) => {
    const limit = checkRateLimit('login', idNumber);
    if (!limit.allowed) {
      throw new Error(`Majaribio mengi mno. Jaribu tena baada ya sekunde ${Math.ceil(limit.retryAfterMs / 1000)}.`);
    }
    const email = sellerEmail(idType, idNumber);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error('Namba au nenosiri si sahihi.');
  }, []);

  const logout = useCallback(async () => {
    if (typeof window !== 'undefined') window.localStorage.removeItem(LOCAL_SELLER_KEY);
    if (isConfigured()) await supabase.auth.signOut();
    setSeller(null);
  }, []);

  return (
    <SellerAuthContext.Provider value={{ seller, isLoading, isAuthenticated: !!seller, signUp, login, logout }}>
      {children}
    </SellerAuthContext.Provider>
  );
}
