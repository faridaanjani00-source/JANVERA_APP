-- =====================================================================
-- janvera_demo_seed.sql — AKUN DEMO JANVÉRA
-- Jalankan di Supabase SQL Editor (hak admin/service), SETELAH schema.sql
-- dan janvera_extension.sql. JANGAN pernah taruh service role key di frontend.
-- Aman dijalankan ulang: memakai ON CONFLICT / delete by user id.
-- =====================================================================

create extension if not exists pgcrypto;

do $$
declare
  uid uuid := '11111111-1111-1111-1111-111111111111'::uuid;
begin
  -- 1. Auth user demo
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password,
    email_confirmed_at, raw_user_meta_data, created_at, updated_at
  )
  values (
    '00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated',
    'demo@janvera.test', crypt('JanveraDemo2026!', gen_salt('bf')),
    now(), '{"full_name":"Pengguna Demo JANVÉRA"}'::jsonb, now(), now()
  )
  on conflict (id) do update set
    email = excluded.email,
    encrypted_password = excluded.encrypted_password,
    email_confirmed_at = coalesce(auth.users.email_confirmed_at, now()),
    raw_user_meta_data = excluded.raw_user_meta_data,
    updated_at = now();

  -- 2. Profil & preferensi (trigger handle_new_user juga membuat ini)
  insert into profiles (id, full_name, avatar_id, tagline)
  values (uid, 'Pengguna Demo JANVÉRA', 'luffy', 'Keuangan Terarah, Hidup Lebih Bermakna.')
  on conflict (id) do update set
    full_name = excluded.full_name,
    avatar_id = excluded.avatar_id,
    tagline = excluded.tagline,
    updated_at = now();

  insert into financial_settings (user_id) values (uid) on conflict do nothing;

  -- 3. Data contoh: bersihkan dulu agar seed bisa diulang
  delete from transactions where user_id = uid;
  delete from recurring_transactions where user_id = uid;
  delete from savings_goal_entries where user_id = uid;
  delete from savings_goals where user_id = uid;
  delete from bills where user_id = uid;
  delete from budgets where user_id = uid;
  delete from accounts where user_id = uid;
  delete from categories where user_id = uid;

  -- 4. Sumber dana
  insert into accounts (id, user_id, name, type, bank_name, allocation, initial_balance)
  values
    ('aaaaaaaa-0000-0000-0000-000000000001', uid, 'Dompet Tunai',  'wallet', null,    'general',    2500000),
    ('aaaaaaaa-0000-0000-0000-000000000002', uid, 'BCA Utama',     'bank',   'BCA',    'general',   18000000),
    ('aaaaaaaa-0000-0000-0000-000000000003', uid, 'BRI Dana Darurat','bank', 'BRI',    'emergency', 12000000),
    ('aaaaaaaa-0000-0000-0000-000000000004', uid, 'Tabungan Mandiri','bank', 'Mandiri','savings',    8000000);

  -- 5. Kategori kustom demo dengan ikon berbeda
  insert into categories (id, user_id, name, type, sort_order, icon)
  values
    ('cccccccc-0000-0000-0000-000000000001', uid, 'Kopi',      'expense', 101, '☕'),
    ('cccccccc-0000-0000-0000-000000000002', uid, 'Pet',       'expense', 102, '🐾'),
    ('cccccccc-0000-0000-0000-000000000003', uid, 'Freelance', 'income',  101, '💻');

  -- 6. Transaksi realistis (WIB)
  insert into transactions (user_id, type, amount, account_id, category_id, transaction_at, title, payment_method, note)
  select uid, 'income', 14500000,
         'aaaaaaaa-0000-0000-0000-000000000002', id,
         (date_trunc('month', now()) + interval '1 day') at time zone 'Asia/Jakarta',
         'Gaji bulanan', 'Transfer Bank', 'Gaji utama'
  from categories where user_id is null and name = 'Gaji'
  union all
  select uid, 'income', 2750000,
         'aaaaaaaa-0000-0000-0000-000000000002', id,
         (date_trunc('month', now()) + interval '9 days') at time zone 'Asia/Jakarta',
         'Proyek desain', 'Transfer Bank', 'Pembayaran freelancer'
  from categories where user_id = uid and name = 'Freelance'
  union all
  select uid, 'expense', 3200000,
         'aaaaaaaa-0000-0000-0000-000000000002', id,
         (date_trunc('month', now()) + interval '2 days') at time zone 'Asia/Jakarta',
         'Sewa rumah', 'Transfer Bank', 'Sewa bulanan'
  from categories where user_id is null and name = 'Perumahan'
  union all
  select uid, 'expense', 1250000,
         'aaaaaaaa-0000-0000-0000-000000000001', id,
         (date_trunc('month', now()) + interval '3 days') at time zone 'Asia/Jakarta',
         'Belanja mingguan', 'Tunai', 'Pasar tradisional'
  from categories where user_id is null and name = 'Makan & Minum'
  union all
  select uid, 'expense', 450000,
         'aaaaaaaa-0000-0000-0000-000000000001', id,
         (date_trunc('month', now()) + interval '4 days') at time zone 'Asia/Jakarta',
         'Bensin', 'Tunai', 'Transportasi harian'
  from categories where user_id is null and name = 'Transportasi'
  union all
  select uid, 'expense', 275000,
         'aaaaaaaa-0000-0000-0000-000000000001', id,
         (date_trunc('month', now()) + interval '5 days') at time zone 'Asia/Jakarta',
         'Kopi sore', 'E-Wallet', 'Kopi susu'
  from categories where user_id = uid and name = 'Kopi'
  union all
  select uid, 'expense', 680000,
         'aaaaaaaa-0000-0000-0000-000000000002', id,
         (date_trunc('month', now()) + interval '6 days') at time zone 'Asia/Jakarta',
         'Listrik & air', 'Transfer Bank', 'Tagihan rumah'
  from categories where user_id is null and name = 'Tagihan & Utilitas';

  -- 7. Anggaran bulan ini
  insert into budgets (user_id, month, category_id, amount)
  select uid, date_trunc('month', now())::date, id, 3000000
  from categories where user_id is null and name = 'Makan & Minum'
  union all
  select uid, date_trunc('month', now())::date, id, 1000000
  from categories where user_id is null and name = 'Transportasi'
  union all
  select uid, date_trunc('month', now())::date, id, 4000000
  from categories where user_id is null and name = 'Perumahan'
  on conflict do nothing;

  -- 8. Target tabungan
  insert into savings_goals (id, user_id, name, target_amount, target_date, note)
  values ('dddddddd-0000-0000-0000-000000000001', uid, 'Liburan ke Jepang', 30000000,
          (date_trunc('month', now()) + interval '8 months')::date, 'Target dana perjalanan')
  on conflict (id) do update set name = excluded.name, target_amount = excluded.target_amount;

  insert into savings_goal_entries (user_id, goal_id, entry_type, amount, note)
  select uid, id, 'deposit', 2500000, 'Setoran awal'
  from savings_goals where user_id = uid and name = 'Liburan ke Jepang';

  -- 9. Tagihan & pengingat
  insert into bills (user_id, name, amount, due_date, repeat_monthly, reminder_days)
  values
    (uid, 'Internet', 350000, (date_trunc('month', now()) + interval '15 days')::date, true, 3),
    (uid, 'Asuransi', 750000, (date_trunc('month', now()) + interval '20 days')::date, true, 5);

  -- 10. Transaksi berulang
  insert into recurring_transactions (user_id, type, amount, account_id, category_id, note, frequency, start_date, next_run_date)
  select uid, 'expense', 3200000,
         'aaaaaaaa-0000-0000-0000-000000000002', id,
         'Sewa rumah otomatis', 'monthly',
         (date_trunc('month', now()) + interval '25 days')::date,
         (date_trunc('month', now()) + interval '25 days')::date
  from categories where user_id is null and name = 'Perumahan';
end $$;
