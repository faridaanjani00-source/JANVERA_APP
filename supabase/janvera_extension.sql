-- =====================================================================
-- janvera_extension.sql
-- Pengembangan JANVÉRA (ADDITIF, aman dijalankan berulang)
-- Tidak menghapus tabel/data lama. Jalankan setelah schema.sql.
-- =====================================================================

-- Tambahan profil (avatar & preferensi tampilan)
alter table profiles add column if not exists avatar_id text not null default 'coin';
alter table profiles add column if not exists avatar_url text;
alter table profiles add column if not exists tagline text;

-- ---------- BUDGETS ----------
create table if not exists budgets (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references profiles(id) on delete cascade,
  month       date not null, -- tanggal 1 bulan terkait
  category_id uuid not null references categories(id) on delete restrict,
  amount      bigint not null check (amount > 0),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (user_id, month, category_id)
);
create index if not exists idx_budgets_user_month on budgets(user_id, month);
drop trigger if exists trg_budgets_updated on budgets;
create trigger trg_budgets_updated before update on budgets
  for each row execute function set_updated_at();

-- ---------- SAVINGS GOALS ----------
create table if not exists savings_goals (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references profiles(id) on delete cascade,
  name          text not null,
  target_amount bigint not null check (target_amount > 0),
  target_date   date,
  note          text,
  is_completed  boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists idx_goals_user on savings_goals(user_id, created_at desc);
drop trigger if exists trg_goals_updated on savings_goals;
create trigger trg_goals_updated before update on savings_goals
  for each row execute function set_updated_at();

create table if not exists savings_goal_entries (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references profiles(id) on delete cascade,
  goal_id    uuid not null references savings_goals(id) on delete cascade,
  entry_type text not null check (entry_type in ('deposit','withdraw')),
  amount     bigint not null check (amount > 0),
  note       text,
  entry_at   timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists idx_goal_entries_goal on savings_goal_entries(goal_id, entry_at desc);
create index if not exists idx_goal_entries_user on savings_goal_entries(user_id);

-- ---------- BILLS ----------
create table if not exists bills (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references profiles(id) on delete cascade,
  name           text not null,
  amount         bigint not null check (amount > 0),
  due_date       date not null,
  repeat_monthly boolean not null default true,
  reminder_days  int not null default 3 check (reminder_days >= 0 and reminder_days <= 60),
  is_paid        boolean not null default false,
  paid_at        timestamptz,
  notes          text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists idx_bills_user_due on bills(user_id, due_date);
drop trigger if exists trg_bills_updated on bills;
create trigger trg_bills_updated before update on bills
  for each row execute function set_updated_at();

-- ---------- RECURRING TRANSACTIONS ----------
create table if not exists recurring_transactions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references profiles(id) on delete cascade,
  type         transaction_type not null,
  amount       bigint not null check (amount > 0),
  account_id   uuid not null references accounts(id) on delete restrict,
  category_id  uuid not null references categories(id) on delete restrict,
  note         text,
  frequency    text not null check (frequency in ('daily','weekly','monthly','yearly')),
  start_date   date not null,
  next_run_date date not null,
  last_run_date date,
  is_active    boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists idx_recurring_user_next on recurring_transactions(user_id, is_active, next_run_date);
drop trigger if exists trg_recurring_updated on recurring_transactions;
create trigger trg_recurring_updated before update on recurring_transactions
  for each row execute function set_updated_at();

-- ---------- RLS ----------
alter table budgets enable row level security;
alter table savings_goals enable row level security;
alter table savings_goal_entries enable row level security;
alter table bills enable row level security;
alter table recurring_transactions enable row level security;

drop policy if exists "budgets_own" on budgets;
create policy "budgets_own" on budgets
  for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "goals_own" on savings_goals;
create policy "goals_own" on savings_goals
  for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "goal_entries_own" on savings_goal_entries;
create policy "goal_entries_own" on savings_goal_entries
  for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "bills_own" on bills;
create policy "bills_own" on bills
  for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "recurring_own" on recurring_transactions;
create policy "recurring_own" on recurring_transactions
  for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

grant select, insert, update, delete on budgets, savings_goals, savings_goal_entries, bills, recurring_transactions to authenticated;

-- =====================================================================
-- PENGELUARAN LENGKAP (ADDITIF)
-- =====================================================================

-- KategoriMilik pengguna bisa punya ikon sendiri.
alter table categories add column if not exists icon text;

-- Detail transaksi: nama, metode bayar, dan bukti struk.
alter table transactions add column if not exists title text;
alter table transactions add column if not exists payment_method text;
alter table transactions add column if not exists receipt_url text;
alter table transactions add column if not exists receipt_name text;

create index if not exists idx_tx_user_title on transactions (user_id, title);

-- ---------- KATEGORI PENGELUARAN BAWAAN (11) ----------
-- user_id NULL = kategori sistem, terlihat semua pengguna.
insert into categories (user_id, name, type, sort_order, icon)
values
  (null, 'Makan & Minum',      'expense', 1,  '🍜'),
  (null, 'Transportasi',      'expense', 2,  '🚌'),
  (null, 'Belanja',           'expense', 3,  '🛍️'),
  (null, 'Tagihan & Utilitas','expense', 4,  '🧾'),
  (null, 'Kesehatan',         'expense', 5,  '💊'),
  (null, 'Pendidikan',        'expense', 6,  '📚'),
  (null, 'Hiburan',           'expense', 7,  '🎬'),
  (null, 'Perumahan',         'expense', 8,  '🏠'),
  (null, 'Keluarga',          'expense', 9,  '👨‍👩‍👧'),
  (null, 'Olahraga',          'expense', 10, '🏃'),
  (null, 'Lain-lain',         'expense', 11, '✨')
on conflict do nothing;

-- ---------- STORAGE (opsional; aplikasi juga mendukung data URL di DB) ----------
insert into storage.buckets (id, name, public, file_size_limit)
values
  ('janvera-avatars',  'janvera-avatars',  true,  5242880),
  ('janvera-receipts', 'janvera-receipts', false, 5242880)
on conflict (id) do nothing;

drop policy if exists "avatar own read" on storage.objects;
create policy "avatar own read" on storage.objects
  for select using (bucket_id = 'janvera-avatars');
drop policy if exists "avatar own write" on storage.objects;
create policy "avatar own write" on storage.objects
  for all using (
    bucket_id = 'janvera-avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  ) with check (
    bucket_id = 'janvera-avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "receipt own read" on storage.objects;
create policy "receipt own read" on storage.objects
  for select using (
    bucket_id = 'janvera-receipts'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
drop policy if exists "receipt own write" on storage.objects;
create policy "receipt own write" on storage.objects
  for all using (
    bucket_id = 'janvera-receipts'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  ) with check (
    bucket_id = 'janvera-receipts'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
