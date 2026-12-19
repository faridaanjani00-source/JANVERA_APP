-- =====================================================================
-- seed.sql — Data awal & data demo (HANYA UNTUK DEVELOPMENT)
-- Jalankan setelah schema.sql
-- Login demo : demo@keuangan.test
-- Password   : Demo12345!
-- =====================================================================

-- ---------- 1. KATEGORI BAWAAN SISTEM (user_id NULL) ----------
insert into categories (user_id, name, type, sort_order) values
  (null, 'Kebutuhan Pribadi',      'expense', 1),
  (null, 'Kesehatan',              'expense', 2),
  (null, 'Makan & Minum',          'expense', 3),
  (null, 'Transportasi',           'expense', 4),
  (null, 'Lain-lain',              'expense', 5),
  (null, 'Gaji',                   'income',  1),
  (null, 'Penghasilan Tambahan',   'income',  2),
  (null, 'Lain-lain',              'income',  3)
on conflict do nothing;

-- ---------- 2. USER DEMO ----------
-- Trigger on_auth_user_created otomatis membuat profiles & financial_settings
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, email_change, email_change_token_new, recovery_token
) values (
  '00000000-0000-0000-0000-000000000000',
  '11111111-1111-1111-1111-111111111111',
  'authenticated', 'authenticated',
  'demo@keuangan.test',
  crypt('Demo12345!', gen_salt('bf')),
  now(),
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"Demo User"}',
  now(), now(), '', '', '', ''
) on conflict (id) do nothing;

insert into auth.identities (
  id, user_id, provider_id, identity_data, provider,
  last_sign_in_at, created_at, updated_at
) values (
  gen_random_uuid(),
  '11111111-1111-1111-1111-111111111111',
  '11111111-1111-1111-1111-111111111111',
  jsonb_build_object('sub', '11111111-1111-1111-1111-111111111111',
                     'email', 'demo@keuangan.test',
                     'email_verified', true),
  'email', now(), now(), now()
) on conflict do nothing;

-- ---------- 3. SUMBER DANA ----------
insert into accounts (id, user_id, name, type, bank_name, account_number, allocation, initial_balance) values
  ('aaaaaaaa-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111',
   'Dompet',             'wallet', null,      null,         'general',   5000000),
  ('aaaaaaaa-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111',
   'BCA Utama',          'bank',   'BCA',     '1234567890', 'general',   5000000),
  ('aaaaaaaa-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111',
   'BRI Dana Darurat',   'bank',   'BRI',     '0987654321', 'emergency', 15000000),
  ('aaaaaaaa-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111',
   'Tabungan Mandiri',   'bank',   'Mandiri', '1122334455', 'savings',   20000000)
on conflict (id) do nothing;

-- ---------- 4. TRANSAKSI 12 BULAN TERAKHIR ----------
-- Riwayat transaksi/pemasukan demo sengaja dikosongkan sesuai permintaan.
/*
-- Gaji: tanggal 1 pukul 09:00, masuk ke BCA Utama
insert into transactions (user_id, account_id, category_id, type, amount, transaction_at, note)
select
  '11111111-1111-1111-1111-111111111111',
  'aaaaaaaa-0000-0000-0000-000000000002',
  (select id from categories where user_id is null and type = 'income' and name = 'Gaji'),
  'income', 8000000,
  date_trunc('month', now()) - make_interval(months => m) + make_interval(hours => 9),
  'Gaji bulanan'
from generate_series(0, 11) m;

-- Penghasilan tambahan: tiap 3 bulan
insert into transactions (user_id, account_id, category_id, type, amount, transaction_at, note)
select
  '11111111-1111-1111-1111-111111111111',
  'aaaaaaaa-0000-0000-0000-000000000002',
  (select id from categories where user_id is null and type = 'income' and name = 'Penghasilan Tambahan'),
  'income', 1500000,
  date_trunc('month', now()) - make_interval(months => m) + make_interval(days => 9, hours => 15),
  'Proyek freelance'
from generate_series(0, 11) m
where m % 3 = 0;

-- Pemasukan lain-lain: sekali
insert into transactions (user_id, account_id, category_id, type, amount, transaction_at, note)
values (
  '11111111-1111-1111-1111-111111111111',
  'aaaaaaaa-0000-0000-0000-000000000001',
  (select id from categories where user_id is null and type = 'income' and name = 'Lain-lain'),
  'income', 250000,
  date_trunc('month', now()) - interval '2 months' + interval '12 days 11 hours',
  'Hadiah ulang tahun'
);

-- Pengeluaran bulanan (hari 2–14 agar tidak melewati tanggal hari ini)
insert into transactions (user_id, account_id, category_id, type, amount, transaction_at, note)
select
  '11111111-1111-1111-1111-111111111111',
  case e.acc when 'dompet' then 'aaaaaaaa-0000-0000-0000-000000000001'::uuid
                            else 'aaaaaaaa-0000-0000-0000-000000000002'::uuid end,
  (select id from categories where user_id is null and type = 'expense' and name = e.cat),
  'expense',
  e.amt + ((m * 7919 + e.d * 31) % 5) * 10000,
  date_trunc('month', now()) - make_interval(months => m)
    + make_interval(days => e.d, hours => e.hr, mins => (e.d * 7) % 60),
  e.note
from generate_series(0, 11) m
cross join (values
  ('Makan & Minum',     'dompet', 45000,   2,  12, 'Makan siang'),
  ('Makan & Minum',     'dompet', 60000,   4,  19, 'Makan malam'),
  ('Makan & Minum',     'bank',   850000,  6,  17, 'Belanja bulanan supermarket'),
  ('Makan & Minum',     'dompet', 35000,   9,  8,  'Sarapan & kopi'),
  ('Transportasi',      'dompet', 50000,   3,  7,  'Ojek online'),
  ('Transportasi',      'bank',   300000,  8,  10, 'Bensin'),
  ('Kebutuhan Pribadi', 'bank',   450000,  5,  14, 'Tagihan listrik & internet'),
  ('Kebutuhan Pribadi', 'bank',   200000,  11, 16, 'Perlengkapan mandi'),
  ('Kesehatan',         'bank',   150000,  10, 13, 'Obat & vitamin'),
  ('Lain-lain',         'dompet', 100000,  13, 20, 'Hiburan / nonton')
) as e(cat, acc, amt, d, hr, note);

-- Pengeluaran besar sesekali (kesehatan, tiap 4 bulan)
insert into transactions (user_id, account_id, category_id, type, amount, transaction_at, note)
select
  '11111111-1111-1111-1111-111111111111',
  'aaaaaaaa-0000-0000-0000-000000000002',
  (select id from categories where user_id is null and type = 'expense' and name = 'Kesehatan'),
  'expense', 750000,
  date_trunc('month', now()) - make_interval(months => m) + make_interval(days => 12, hours => 10),
  'Periksa dokter & lab'
from generate_series(0, 11) m
where m % 4 = 1;
*/
