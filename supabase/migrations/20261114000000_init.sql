-- Kantong: initial schema
-- Mirrors the local data model in lib/types.ts (version 2). Every row belongs to one user and
-- is only visible to that user (row level security). Ids are generated on the device, so the
-- primary key is (user_id, id).

-- ---------------------------------------------------------------------------
-- helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles: one row per user
-- ---------------------------------------------------------------------------
create table public.profiles (
  user_id        uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  name           text        not null check (char_length(name) between 1 and 40),
  payday         smallint    not null check (payday between 1 and 31),
  closed_periods text[]      not null default '{}',
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- envelopes (amplop)
-- ---------------------------------------------------------------------------
create table public.envelopes (
  user_id    uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  id         text        not null,
  name       text        not null check (char_length(name) between 1 and 40),
  icon       text        not null,
  color      text        not null check (color in ('merah', 'biru', 'hijau', 'ungu', 'cokelat', 'abu')),
  kind       text        not null check (kind in ('harian', 'tetap', 'tabungan')),
  budget     bigint      not null check (budget >= 0),
  archived   boolean     not null default false,
  sort       integer     not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- ---------------------------------------------------------------------------
-- subscriptions (langganan)
-- ---------------------------------------------------------------------------
create table public.subscriptions (
  user_id     uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  id          text        not null,
  envelope_id text        not null,
  name        text        not null check (char_length(name) between 1 and 60),
  amount      bigint      not null check (amount > 0),
  day         smallint    not null check (day between 1 and 31),
  monogram    text        not null,
  updated_at  timestamptz not null default now(),
  primary key (user_id, id),
  foreign key (user_id, envelope_id) references public.envelopes (user_id, id)
);

-- ---------------------------------------------------------------------------
-- goals (target tabungan)
-- ---------------------------------------------------------------------------
create table public.goals (
  user_id    uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  id         text        not null,
  name       text        not null check (char_length(name) between 1 and 40),
  icon       text        not null,
  color      text        not null check (color in ('merah', 'biru', 'hijau', 'ungu', 'cokelat', 'abu')),
  target     bigint      not null check (target > 0),
  saved      bigint      not null default 0 check (saved >= 0),
  deadline   text        not null check (deadline ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- ---------------------------------------------------------------------------
-- transactions (pengeluaran)
-- ---------------------------------------------------------------------------
create table public.transactions (
  user_id         uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  id              text        not null,
  envelope_id     text        not null,
  amount          bigint      not null check (amount > 0),
  note            text        not null default '',
  spent_at        timestamptz not null,
  -- no foreign key: payment history stays when a subscription is deleted
  subscription_id text,
  updated_at      timestamptz not null default now(),
  primary key (user_id, id),
  foreign key (user_id, envelope_id) references public.envelopes (user_id, id)
);
create index transactions_user_spent_at on public.transactions (user_id, spent_at desc);

-- ---------------------------------------------------------------------------
-- adjustments: per-period budget changes (pindah, pemasukan, setor, sisa, kembali)
-- ---------------------------------------------------------------------------
create table public.adjustments (
  user_id     uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  id          text        not null,
  envelope_id text        not null,
  amount      bigint      not null,
  kind        text        not null check (kind in ('pindah', 'pemasukan', 'setor', 'sisa', 'kembali')),
  note        text        not null default '',
  at          timestamptz not null,
  group_id    text,
  goal_id     text,
  updated_at  timestamptz not null default now(),
  primary key (user_id, id),
  foreign key (user_id, envelope_id) references public.envelopes (user_id, id)
);
create index adjustments_user_at on public.adjustments (user_id, at desc);

-- ---------------------------------------------------------------------------
-- updated_at triggers + row level security
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array['profiles', 'envelopes', 'subscriptions', 'goals', 'transactions', 'adjustments'] loop
    execute format(
      'create trigger %I before update on public.%I for each row execute function public.set_updated_at()',
      t || '_updated_at', t
    );
    execute format('alter table public.%I enable row level security', t);
    -- explicit, in case the project does not grant new tables to the Data API automatically
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format(
      'create policy "Users manage their own rows" on public.%I for all to authenticated
         using ((select auth.uid()) = user_id)
         with check ((select auth.uid()) = user_id)',
      t
    );
  end loop;
end;
$$;
