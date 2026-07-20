-- 0001_init.sql — Halali's initial schema: seller profiles + the hash-chained
-- ledger. The ledger table is the trust boundary the whole product's
-- integrity claim rests on, so it is INSERT-ONLY by design at the database
-- level, not just by convention in application code:
--   1. No UPDATE/DELETE RLS policy exists for any role (default-deny).
--   2. UPDATE/DELETE privileges are explicitly REVOKEd from anon/authenticated
--      as a hard backstop — even a future bad policy can't undo this without
--      an explicit GRANT.
-- A device's local Dexie hash chain is mirrored here on sync; this table is
-- the independent server-side witness to what each device claimed at sync
-- time (see src/lib/sync.ts).

create table if not exists seller_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  id_type text not null check (id_type in ('nida', 'tin')),
  id_number text not null,
  name text not null,
  phone text not null,
  platform text not null check (platform in ('instagram', 'tiktok', 'facebook', 'whatsapp', 'airbnb', 'content', 'other')),
  handle text not null,
  created_at timestamptz not null default now()
);

create table if not exists ledger_entries (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references auth.users(id) on delete cascade,
  seq integer not null check (seq > 0),
  prev_hash text not null,
  hash text not null,
  created_at timestamptz not null,
  payload jsonb not null,
  synced_at timestamptz not null default now(),
  unique (seller_id, seq),
  unique (seller_id, hash)
);

create index if not exists ledger_entries_seller_seq_idx on ledger_entries (seller_id, seq);
create index if not exists ledger_entries_created_at_idx on ledger_entries (created_at desc);

alter table seller_profiles enable row level security;
alter table ledger_entries enable row level security;

-- seller_profiles: a seller can create and read only their own profile row.
-- No UPDATE/DELETE policy exists — a profile is corrected by a new
-- 'registration' ledger entry, not by editing this row, for the same
-- append-only reasoning as the ledger itself.
create policy "sellers insert own profile"
  on seller_profiles for insert
  to authenticated
  with check (id = auth.uid());

create policy "sellers read own profile"
  on seller_profiles for select
  to authenticated
  using (id = auth.uid());

-- ledger_entries: insert-only. A seller can append rows to their own chain
-- and read their own history — nothing else. No UPDATE or DELETE policy is
-- defined for any role.
create policy "sellers insert own ledger entries"
  on ledger_entries for insert
  to authenticated
  with check (seller_id = auth.uid());

create policy "sellers read own ledger entries"
  on ledger_entries for select
  to authenticated
  using (seller_id = auth.uid());

-- Hard backstop: revoke UPDATE/DELETE outright so a future mistaken policy
-- addition can't silently make history mutable again without an explicit,
-- reviewable GRANT alongside it.
revoke update, delete on ledger_entries from anon, authenticated;
revoke update, delete on seller_profiles from anon, authenticated;
