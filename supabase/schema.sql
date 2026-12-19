-- =====================================================================
-- schema.sql — Aplikasi Pencatatan Keuangan Personal (Supabase / PostgreSQL)
-- Jalankan lebih dulu, sebelum seed.sql
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- ENUM ----------
do $$ begin
  create type account_type as enum ('wallet', 'bank');
exception when duplicate_object then null; end $$;
do $$ begin
  create type account_allocation as enum ('general', 'emergency', 'savings', 'investment');
exception when duplicate_object then null; end $$;
do $$ begin
  create type transaction_type as enum ('income', 'expense');
exception when duplicate_object then null; end $$;

-- ---------- UTIL: updated_at ----------
create or replace function set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------- PROFILES ----------
create table if not exists profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  full_name  text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
drop trigger if exists trg_profiles_updated on profiles;
create trigger trg_profiles_updated before update on profiles
  for each row execute function set_updated_at();

-- ---------- FINANCIAL SETTINGS ----------
create table if not exists financial_settings (
  user_id              uuid primary key references profiles(id) on delete cascade,
  emergency_min_months int not null default 3  check (emergency_min_months > 0),
  emergency_max_months int not null default 6  check (emergency_max_months >= emergency_min_months),
  savings_multiplier   int not null default 24 check (savings_multiplier > 0),
  income_basis_months  int not null default 3  check (income_basis_months between 1 and 12),
  updated_at           timestamptz not null default now()
);
drop trigger if exists trg_settings_updated on financial_settings;
create trigger trg_settings_updated before update on financial_settings
  for each row execute function set_updated_at();

-- ---------- AUTO-CREATE PROFILE SAAT USER BARU ----------
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''));
  insert into financial_settings (user_id) values (new.id);
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ---------- ACCOUNTS (sumber dana: dompet & rekening/bank) ----------
create table if not exists accounts (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references profiles(id) on delete cascade,
  name            text not null,
  type            account_type not null,
  bank_name       text,
  account_number  text,
  allocation      account_allocation not null default 'general',
  initial_balance bigint not null default 0 check (initial_balance >= 0),
  is_active       boolean not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists idx_accounts_user on accounts(user_id);
drop trigger if exists trg_accounts_updated on accounts;
create trigger trg_accounts_updated before update on accounts
  for each row execute function set_updated_at();

-- ---------- CATEGORIES (user_id NULL = kategori bawaan sistem) ----------
create table if not exists categories (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid references profiles(id) on delete cascade,
  name       text not null,
  type       transaction_type not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create unique index if not exists uq_categories_user_type_name
  on categories (coalesce(user_id, '00000000-0000-0000-0000-000000000000'::uuid), type, name);

-- ---------- TRANSACTIONS ----------
create table if not exists transactions (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references profiles(id) on delete cascade,
  account_id     uuid not null references accounts(id)   on delete restrict,
  category_id    uuid not null references categories(id) on delete restrict,
  type           transaction_type not null,
  amount         bigint not null check (amount > 0),
  transaction_at timestamptz not null default now(),   -- waktu kejadian (input pengguna)
  note           text,
  created_at     timestamptz not null default now(),   -- waktu pencatatan (otomatis)
  updated_at     timestamptz not null default now()
);
create index if not exists idx_tx_user_date on transactions (user_id, transaction_at desc);
create index if not exists idx_tx_account   on transactions (account_id);
create index if not exists idx_tx_category  on transactions (user_id, type, category_id);
drop trigger if exists trg_tx_updated on transactions;
create trigger trg_tx_updated before update on transactions
  for each row execute function set_updated_at();

-- Validasi: tipe kategori harus sama dengan tipe transaksi, akun & kategori milik user
create or replace function validate_transaction() returns trigger
language plpgsql as $$
declare
  cat_type  transaction_type;
  cat_owner uuid;
  acc_owner uuid;
begin
  select type, user_id into cat_type, cat_owner from categories where id = new.category_id;
  if cat_type is distinct from new.type then
    raise exception 'Tipe kategori tidak sesuai dengan tipe transaksi';
  end if;
  if cat_owner is not null and cat_owner <> new.user_id then
    raise exception 'Kategori bukan milik pengguna';
  end if;
  select user_id into acc_owner from accounts where id = new.account_id;
  if acc_owner is distinct from new.user_id then
    raise exception 'Sumber dana bukan milik pengguna';
  end if;
  return new;
end $$;

drop trigger if exists trg_tx_validate on transactions;
create trigger trg_tx_validate before insert or update on transactions
  for each row execute function validate_transaction();

-- ---------- TRANSFERS (disiapkan untuk fase berikutnya) ----------
create table if not exists transfers (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references profiles(id) on delete cascade,
  from_account_id uuid not null references accounts(id) on delete restrict,
  to_account_id   uuid not null references accounts(id) on delete restrict,
  amount          bigint not null check (amount > 0),
  transferred_at  timestamptz not null default now(),
  note            text,
  created_at      timestamptz not null default now(),
  check (from_account_id <> to_account_id)
);
create index if not exists idx_transfers_user on transfers (user_id, transferred_at desc);

-- ---------- VIEW: SALDO PER SUMBER DANA ----------
-- Semua kolom accounts ikut disertakan agar `select *` dari aplikasi (termasuk
-- created_at / updated_at / account_number) tetap bekerja dengan RLS.
drop view if exists account_balances;
create or replace view account_balances with (security_invoker = true) as
select
  a.id, a.user_id, a.name, a.type, a.bank_name, a.account_number,
  a.allocation, a.initial_balance, a.is_active, a.created_at, a.updated_at,
  a.initial_balance
  + coalesce((select sum(case t.type when 'income' then t.amount else -t.amount end)
              from transactions t where t.account_id = a.id), 0)
  + coalesce((select sum(x.amount) from transfers x where x.to_account_id   = a.id), 0)
  - coalesce((select sum(x.amount) from transfers x where x.from_account_id = a.id), 0)
  as balance
from accounts a;

-- ---------- FUNGSI: ARUS KAS BULANAN (bar chart) ----------
drop function if exists monthly_cash_flow(int);
create or replace function monthly_cash_flow(p_year int)
returns table (month int, income numeric, expense numeric)
language sql stable security invoker as $$
  select m,
         coalesce(sum(t.amount) filter (where t.type = 'income'),  0),
         coalesce(sum(t.amount) filter (where t.type = 'expense'), 0)
  from generate_series(1, 12) m
  left join transactions t
    on t.user_id = auth.uid()
   and extract(year  from t.transaction_at at time zone 'Asia/Jakarta') = p_year
   and extract(month from t.transaction_at at time zone 'Asia/Jakarta') = m
  group by m
  order by m
$$;

-- ---------- FUNGSI: DISTRIBUSI PENGELUARAN (pie chart) ----------
drop function if exists expense_distribution(timestamptz, timestamptz);
create or replace function expense_distribution(p_start timestamptz, p_end timestamptz)
returns table (category text, total numeric, percentage numeric)
language sql stable security invoker as $$
  select c.name,
         sum(t.amount)::numeric,
         round(sum(t.amount) * 100.0 / sum(sum(t.amount)) over (), 1)
  from transactions t
  join categories c on c.id = t.category_id
  where t.user_id = auth.uid()
    and t.type = 'expense'
    and t.transaction_at >= p_start
    and t.transaction_at <  p_end
  group by c.name
  order by 2 desc
$$;

-- ---------- ROW LEVEL SECURITY ----------
alter table profiles           enable row level security;
alter table financial_settings enable row level security;
alter table accounts           enable row level security;
alter table categories         enable row level security;
alter table transactions       enable row level security;
alter table transfers          enable row level security;

drop policy if exists "profiles_own" on profiles;
create policy "profiles_own" on profiles
  for all using (id = (select auth.uid())) with check (id = (select auth.uid()));

drop policy if exists "settings_own" on financial_settings;
create policy "settings_own" on financial_settings
  for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "accounts_own" on accounts;
create policy "accounts_own" on accounts
  for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "categories_read" on categories;
create policy "categories_read" on categories
  for select using (user_id is null or user_id = (select auth.uid()));
drop policy if exists "categories_write" on categories;
create policy "categories_write" on categories
  for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "transactions_own" on transactions;
create policy "transactions_own" on transactions
  for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "transfers_own" on transfers;
create policy "transfers_own" on transfers
  for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on all functions in schema public to authenticated;
