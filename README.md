# Catatan Keuangan

Aplikasi pencatatan keuangan pribadi berbasis web — mencatat pemasukan & pengeluaran,
mengelola sumber dana (dompet/rekening), serta menilai kesehatan keuangan.

**Stack:** Next.js (App Router) + Supabase (Auth, Postgres, RLS) · React 19 · Tailwind CSS · Recharts

**Dokumen PRD:** [PRD & Rancangan Database — Aplikasi Pencatatan Keuangan Personal](<./PRD%20%26%20Rancangan%20Database%20—%20Aplikasi%20Pencatatan%20Keuangan%20Personal.md>)

## Fitur (MVP)

- Login, daftar akun, dan logout via Supabase Auth
- Ringkasan: total saldo, pemasukan/pengeluaran bulan ini, dana darurat, dana tabungan, transaksi terakhir
- Transaksi pengeluaran & pemasukan (nominal Rp, tanggal & jam, kategori, catatan)
- Sumber dana: dompet & rekening bank, dengan peruntukan (general / emergency / savings / investment)
- Analisis: Financial Health Score, arus kas (bar chart), distribusi pengeluaran (pie chart)

## Memulai

```bash
# 1. Salin .env.example ke .env.local dan isi nilai Supabase Anda
cp .env.example .env.local

# 2. WAJIB: buka Supabase Dashboard → project → SQL Editor → New query.
#    Tempel & jalankan seluruh isi supabase/schema.sql, lalu supabase/seed.sql.
#    Tanpa langkah ini semua tabel belum ada dan login demo tidak akan berhasil.

# 3. Jalankan dev server
npm run dev
```

Buka `http://localhost:3000` di Chrome.

- **Paling cepat:** klik **Masuk Mode Demo (tanpa Supabase)** di halaman login.
  Aplikasi langsung bisa dipakai dengan data contoh; perubahan disimpan di cookie
  browser. Tombol **Reset data demo** tersedia di banner aplikasi.
- Akun demo Supabase (tersedia setelah seed): `demo@keuangan.test` / `Demo12345!`
- Alternatif lain: buka `/daftar` untuk membuat akun sendiri. Trigger di
  `schema.sql` akan membuat profil & pengaturan otomatis.

> Jika mendaftar dengan email confirmations aktif, cek inbox email dan klik link
> konfirmasi sebelum login. Jika tabel belum ada, jalankan `schema.sql` lebih dulu.

> Catatan: kunci `NEXT_PUBLIC_SUPABASE_*` harus memakai **publishable/anon key**.
> Kunci `sb_secret_...` hanya untuk keperluan server/administrasi dan tidak
> boleh dimasukkan ke variabel `NEXT_PUBLIC_`.

## Variabel Environment

- `NEXT_PUBLIC_SUPABASE_URL` — URL project Supabase
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — Publishable key Supabase (prioritas)
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Anon key Supabase (fallback)
- `NEXT_PUBLIC_SITE_URL` — Origin kanonis aplikasi production, misalnya `https://domain-vercel-anda.vercel.app`.
  Biarkan tidak diisi saat development lokal; redirect mengikuti origin yang sedang dibuka.

### Redirect OAuth di Vercel dan Supabase

Atur `NEXT_PUBLIC_SITE_URL` pada Vercel untuk **Production** ke domain JANVÉRA yang aktif
(tanpa garis miring di akhir), lalu redeploy. OAuth memakai origin aktif yang sama untuk
membuat PKCE verifier dan menerima callback; ini menjaga cookie tetap pada host yang sama.
Di Supabase → Authentication → URL Configuration:

- set **Site URL** ke domain JANVÉRA production tersebut;
- tambahkan `https://domain-vercel-anda.vercel.app/auth/callback` ke **Redirect URLs**;
- tambahkan `http://localhost:3000/auth/callback` untuk development lokal.

Pastikan URL yang benar-benar dibuka pengguna (termasuk alias/custom domain yang dipakai)
terdaftar sebagai Redirect URL dengan suffix `/auth/callback`. Preview Vercel yang tidak
memiliki `NEXT_PUBLIC_SITE_URL` memakai origin preview tempat proses login dimulai.
Jangan gunakan localhost sebagai Site URL production. Gunakan publishable/anon key di `NEXT_PUBLIC_*`;
jangan pernah memasukkan secret/service-role key ke frontend.

## Struktur Proyek

```
app/
  login/
  daftar/
  (app)/
    ringkasan/
    transaksi/
    pemasukan/
    sumber-dana/
    analisis/
lib/
  supabase/      # client, server, proxy (auth session)
  format.ts      # formatRupiah, formatDateTime
  health-score.ts
  queries.ts
  actions/       # server actions (create/update/delete transaction & account)
  schemas/       # zod validation
components/
middleware → proxy.ts  # proteksi route
supabase/       # schema.sql, seed.sql
```

## Catatan

- Semua halaman aplikasi (kecuali `/login` dan `/daftar`) dilindungi oleh Proxy (`proxy.ts`).
- Data diubah lewat Server Actions dengan validasi zod; setelah mutasi memakai `revalidatePath`.
- RLS aktif di semua tabel; setiap pengguna hanya mengakses datanya sendiri.
- Seed (development only): `demo@keuangan.test` / `Demo12345!`.
