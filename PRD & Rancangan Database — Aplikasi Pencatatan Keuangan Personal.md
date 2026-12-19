# PRD & Rancangan Database — Aplikasi Pencatatan Keuangan Personal

Stack: **Next.js (App Router) + Supabase (Auth, Postgres, RLS)** · Versi 1.0 · 16 November 2026

## 1. Ringkasan Produk

Aplikasi web untuk mencatat **pemasukan dan pengeluaran** pribadi. Setiap transaksi terikat pada **sumber dana** (dompet tunai atau rekening bank) yang bisa ditambah, diubah, dan dinonaktifkan. Aplikasi juga menilai **kesehatan keuangan** pengguna berdasarkan dana darurat, tabungan, dan investasi, serta menampilkan grafik arus kas dan distribusi pengeluaran.

## 2. Tujuan & Metrik Keberhasilan

- Mencatat satu transaksi dalam kurang dari 20 detik.
- Pengguna selalu tahu saldo total, saldo tiap sumber dana, dan posisi dana darurat/tabungan.
- Pengguna memahami kategori pengeluaran terbesar (nominal dan persentase).
- Metrik: jumlah transaksi per pengguna per minggu, retensi mingguan, persentase pengguna yang mencapai tahap dana darurat.

## 3. Ruang Lingkup

**Masuk (MVP):** login/logout, ringkasan, transaksi pengeluaran, pemasukan, kelola sumber dana, analisis & grafik, financial health score, seed data.

**Di luar MVP (rencana):** transfer antar sumber dana (tabel sudah disiapkan), anggaran per kategori, ekspor CSV/PDF, multi-mata uang, lampiran struk, kategori kustom, notifikasi.

## 4. Aturan Format (Wajib di Seluruh Aplikasi)

| Hal | Aturan | Contoh |
| --- | --- | --- |
| Uang | Awalan `Rp`, titik pemisah ribuan, akhiran `,-` | Rp 9.000.000,- |
| Input uang | Hanya angka; titik pemisah muncul otomatis saat mengetik; disimpan sebagai bilangan bulat (tanpa desimal) | 9000000 |
| Tanggal & jam | `dd/mm/yyyy HH:mm` (24 jam), zona waktu Asia/Jakarta | 16/11/2026 14:30 |
| Waktu pencatatan | Kolom `created_at` (timestamptz) otomatis terisi saat data disimpan, tidak bisa diubah pengguna | — |
| Waktu transaksi | Kolom `transaction_at` diisi pengguna (default: saat ini) | — |

Fungsi pembantu:

```ts
export const formatRupiah = (n: number) =>
  `Rp ${new Intl.NumberFormat('id-ID').format(n)},-`;

export const formatDateTime = (d: string | Date) =>
  new Intl.DateTimeFormat('id-ID', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: false,
    timeZone: 'Asia/Jakarta',
  }).format(new Date(d)).replace(',', '').replace('.', ':');
```

## 5. Autentikasi

- Supabase Auth (email + password). Semua halaman selain `/login` dilindungi **middleware** Next.js (`@supabase/ssr`); pengguna tanpa sesi diarahkan ke `/login`.
- Setelah login → `/ringkasan`. Logout tersedia di header.
- Saat pengguna baru terdaftar, trigger database otomatis membuat baris `profiles` dan `financial_settings`.
- Pengguna baru yang belum punya sumber dana diarahkan ke onboarding singkat: tambah minimal satu dompet/rekening.
- Akun demo dari seed: `demo@keuangan.test` / `Demo12345!`.
- Keamanan data: **Row Level Security** aktif di semua tabel; setiap pengguna hanya mengakses datanya sendiri.

## 6. Kebutuhan Fungsional

### 6.1 Menu Ringkasan (`/ringkasan`)

Kartu dan daftar yang ditampilkan:

1. **Total saldo** = jumlah saldo semua sumber dana aktif.
2. **Pemasukan bulan ini** dan **Pengeluaran bulan ini** (bulan kalender, zona Asia/Jakarta).
3. **Dana darurat** = jumlah saldo sumber dana berperuntukan *emergency*.
4. **Dana tabungan** = jumlah saldo sumber dana berperuntukan *savings*.
5. **10 transaksi terakhir** (pemasukan dan pengeluaran digabung, urut `transaction_at` terbaru): tanggal-jam, kategori, sumber dana, catatan, nominal (hijau untuk pemasukan, merah untuk pengeluaran).

### 6.2 Menu Transaksi — Pengeluaran (`/transaksi`)

- Form: nominal, sumber dana (dompet/rekening), kategori, tanggal & jam (`dd/mm/yyyy HH:mm`), catatan (opsional).
- Kategori: **Kebutuhan Pribadi, Kesehatan, Makan & Minum, Transportasi, Lain-lain**.
- Daftar dengan filter bulan, kategori, sumber dana; pencarian catatan; ubah dan hapus (dengan konfirmasi).
- Validasi: nominal > 0, sumber dana wajib, kategori wajib. Peringatan jika saldo sumber dana tidak cukup (tidak memblokir).

### 6.3 Menu Pemasukan (`/pemasukan`)

- Form sama seperti pengeluaran, kategori: **Gaji, Penghasilan Tambahan, Lain-lain**.
- Pemasukan menambah saldo sumber dana yang dipilih.

### 6.4 Sumber Dana (`/sumber-dana`)

- CRUD dompet dan rekening/bank: nama, tipe (`wallet` / `bank`), nama bank, nomor rekening (opsional), saldo awal, **peruntukan** (`general`, `emergency`, `savings`, `investment`), status aktif.
- Saldo dihitung otomatis: saldo awal + pemasukan − pengeluaran (+/− transfer).
- Sumber dana yang sudah punya transaksi tidak dihapus permanen, hanya dinonaktifkan.
- Peruntukan menentukan angka dana darurat, tabungan, dan investasi di Ringkasan dan Analisis.

### 6.5 Menu Analisis & Grafik (`/analisis`)

**a. Financial Health Score (0–100)**

Penghasilan acuan = rata-rata pemasukan bulanan pada N bulan terakhir (default 3, dapat diatur di `financial_settings`).

| Tahap | Target | Keterangan |
| --- | --- | --- |
| 1. Dana darurat | 3–6 × penghasilan bulanan | Minimum 3×, ideal 6× |
| 2. Tabungan | 24 × penghasilan bulanan | Aktif setelah dana darurat ≥ 3× |
| 3. Investasi | Setelah target tabungan tercapai | Baru dipikirkan jika tahap 1 dan 2 selesai |

Perhitungan skor (bobot dapat diatur):

- Dana darurat (maks 40): 30 poin × min(dana ÷ (3 × penghasilan), 1) + 10 poin × progres dari 3× menuju 6×.
- Tabungan (maks 40): 40 × min(tabungan ÷ (24 × penghasilan), 1). Hanya dihitung jika dana darurat ≥ 3×.
- Investasi (maks 20): 20 poin jika tabungan sudah mencapai target dan saldo investasi > 0.

Label: 0–39 *Perlu perhatian*, 40–69 *Cukup*, 70–89 *Sehat*, 90–100 *Sangat sehat*. Tampilkan juga: tahap saat ini, progres tiap target (bar), kekurangan nominal, dan satu saran langkah berikutnya (misalnya "Dana darurat baru 1,8 bulan, tambah Rp 12.000.000,- untuk mencapai 3 bulan"). Jika belum ada data pemasukan, tampilkan keadaan kosong, bukan skor.

**b. Bar chart arus kas setahun** — pilih tahun; 12 bulan (Jan–Des), dua batang per bulan: pemasukan dan pengeluaran. Data dari fungsi `monthly_cash_flow(year)`.

**c. Pie chart distribusi pengeluaran** — pilih periode (bulan ini, 3 bulan, tahun ini, kustom); tiap irisan menampilkan kategori, nominal Rupiah, dan persentase; kategori terbesar disorot. Data dari fungsi `expense_distribution(start, end)`.

Library grafik: Recharts.

## 7. Kebutuhan Non-Fungsional

- Responsif (mobile first), karena pencatatan paling sering dilakukan lewat ponsel.
- Halaman utama memuat dalam < 2 detik pada jaringan 4G.
- Semua kalkulasi uang memakai bilangan bulat (`bigint`), tanpa floating point.
- Aksesibilitas: label form jelas, kontras warna memadai, grafik disertai nilai teks.
- Bahasa antarmuka: Indonesia.
- Backup mengikuti fitur backup Supabase; kunci `service_role` tidak pernah dikirim ke browser.

## 8. Rancangan Database (PostgreSQL / Supabase)

DDL lengkap ada di file `schema.sql`, data awal di `seed.sql`.

### 8.1 Relasi

```
auth.users 1—1 profiles 1—1 financial_settings
profiles 1—N accounts
profiles 1—N categories (user_id NULL = kategori bawaan sistem)
profiles 1—N transactions  (N—1 accounts, N—1 categories)
profiles 1—N transfers     (N—1 accounts sebagai asal, N—1 accounts sebagai tujuan)
```

### 8.2 Tabel

**profiles** — `id` (PK, FK auth.users), `full_name`, `created_at`, `updated_at`.

**financial\_settings** — `user_id` (PK, FK), `emergency_min_months` (default 3), `emergency_max_months` (default 6), `savings_multiplier` (default 24), `income_basis_months` (default 3).

**accounts** (sumber dana)

| Kolom | Tipe | Catatan |
| --- | --- | --- |
| id | uuid PK |  |
| user\_id | uuid FK | pemilik |
| name | text | mis. "Dompet", "BCA Utama" |
| type | enum account\_type | `wallet`, `bank` |
| bank\_name | text null |  |
| account\_number | text null |  |
| allocation | enum account\_allocation | `general`, `emergency`, `savings`, `investment` |
| initial\_balance | bigint | ≥ 0, dalam Rupiah |
| is\_active | boolean | default true |
| created\_at, updated\_at | timestamptz |  |

**categories** — `id`, `user_id` (null = bawaan), `name`, `type` (`income`/`expense`), `sort_order`, `created_at`. Unik per (user, tipe, nama).

**transactions**

| Kolom | Tipe | Catatan |
| --- | --- | --- |
| id | uuid PK |  |
| user\_id | uuid FK |  |
| account\_id | uuid FK → accounts | ON DELETE RESTRICT |
| category\_id | uuid FK → categories | ON DELETE RESTRICT |
| type | enum transaction\_type | `income` / `expense` |
| amount | bigint | > 0 |
| transaction\_at | timestamptz | waktu kejadian (input pengguna) |
| note | text null | catatan opsional |
| created\_at | timestamptz | **waktu pencatatan**, default now() |
| updated\_at | timestamptz | otomatis lewat trigger |

Trigger memastikan tipe kategori sama dengan tipe transaksi dan kategori itu milik sistem atau pengguna yang sama. Indeks: `(user_id, transaction_at desc)`, `(account_id)`, `(user_id, type, category_id)`.

**transfers** (disiapkan untuk fase berikutnya; sudah ikut dihitung di saldo) — `id`, `user_id`, `from_account_id`, `to_account_id`, `amount` (> 0), `transferred_at`, `note`, `created_at`; constraint asal ≠ tujuan.

### 8.3 View & Fungsi

- **`account_balances`** (view, `security_invoker`): saldo tiap sumber dana = saldo awal + pemasukan − pengeluaran + transfer masuk − transfer keluar.
- **`monthly_cash_flow(p_year int)`**: 12 baris (bulan, pemasukan, pengeluaran) untuk bar chart.
- **`expense_distribution(p_start, p_end)`**: kategori, total, persentase untuk pie chart.

### 8.4 Row Level Security

Semua tabel memakai RLS. Kebijakan: `user_id = auth.uid()` untuk baca/tulis. Khusus `categories`, baris dengan `user_id IS NULL` dapat dibaca semua pengguna tetapi tidak dapat diubah.

## 9. Struktur Proyek Next.js

```
app/
  login/page.tsx
  (app)/layout.tsx            # sidebar/bottom-nav + cek sesi
  (app)/ringkasan/page.tsx
  (app)/transaksi/page.tsx    # pengeluaran
  (app)/pemasukan/page.tsx
  (app)/sumber-dana/page.tsx
  (app)/analisis/page.tsx
lib/supabase/{client,server,middleware}.ts
lib/format.ts                 # formatRupiah, formatDateTime
lib/health-score.ts           # perhitungan skor
components/{MoneyInput,TransactionForm,CashFlowChart,ExpensePie,HealthScoreCard}.tsx
middleware.ts                 # proteksi rute
supabase/{schema.sql,seed.sql}
```

Paket: `next`, `@supabase/supabase-js`, `@supabase/ssr`, `recharts`, `zod`, `react-hook-form`, Tailwind CSS. Data diubah lewat Server Actions dengan validasi zod. Variabel lingkungan: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

## 10. Seed Database

`seed.sql` berisi: kategori bawaan (5 pengeluaran, 3 pemasukan), satu pengguna demo (`demo@keuangan.test` / `Demo12345!`), empat sumber dana (Dompet, BCA Utama, BRI Dana Darurat, Tabungan Mandiri), serta transaksi 12 bulan terakhir (gaji bulanan, penghasilan tambahan berkala, dan pengeluaran di semua kategori) agar grafik dan skor langsung terisi.

Cara pakai: jalankan `schema.sql` lalu `seed.sql` di SQL Editor Supabase, atau taruh keduanya di `supabase/` dan jalankan `supabase db reset` untuk lokal. Seed memasukkan pengguna langsung ke tabel `auth.users`, jadi hanya untuk pengembangan, jangan dijalankan di produksi.

## 11. Rencana Rilis

| Milestone | Isi |
| --- | --- |
| M1 | Setup proyek, skema DB, RLS, login/logout, middleware |
| M2 | Sumber dana, transaksi pengeluaran dan pemasukan, MoneyInput, format Rp |
| M3 | Ringkasan |
| M4 | Analisis: bar chart, pie chart, financial health score |
| M5 | QA, uji RLS, perbaikan UI, deploy (Vercel + Supabase) |

## 12. Kriteria Penerimaan Utama

- Pengguna yang belum login tidak dapat membuka halaman aplikasi mana pun.
- Semua nominal tampil sebagai `Rp 9.000.000,-`; input nominal otomatis bertitik.
- Semua tanggal tampil `dd/mm/yyyy HH:mm`; `created_at` tersimpan otomatis.
- Mengubah peruntukan sumber dana langsung mengubah angka dana darurat/tabungan dan skor.
- Pengguna A tidak dapat melihat atau mengubah data pengguna B (diuji).

## 13. Asumsi & Pertanyaan Terbuka

- Dana darurat dan tabungan dihitung dari **peruntukan sumber dana**, bukan dari kategori transaksi. Pindah dana antar rekening nanti memakai fitur transfer.
- Penghasilan acuan memakai rata-rata 3 bulan terakhir; jika pemasukan Anda tidak stabil, angka ini bisa diubah di pengaturan.
- Bobot skor di atas adalah usulan awal dan bisa disesuaikan.
