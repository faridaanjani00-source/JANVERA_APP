-- =====================================================================
-- janvera_profile_settings.sql
-- Perluasan tabel profiles untuk Halaman Profil & Pengaturan JANVÉRA
-- ADDITIF & aman dijalankan berulang (tidak menghapus data lama).
-- Jalankan setelah schema.sql dan janvera_extension.sql.
-- =====================================================================

-- Data informasi pribadi pengguna
alter table profiles add column if not exists phone text;
alter table profiles add column if not exists birth_date date;
alter table profiles add column if not exists gender text;

do $$ begin
  alter table profiles
    add constraint profiles_gender_check
    check (gender is null or gender in ('female', 'male', 'other'));
exception when duplicate_object then null; end $$;

-- Preferensi tampilan & bahasa aplikasi
alter table profiles add column if not exists theme text not null default 'light';
alter table profiles add column if not exists accent text not null default 'burgundy';
alter table profiles add column if not exists language text not null default 'id';

do $$ begin
  alter table profiles
    add constraint profiles_theme_check
    check (theme in ('light', 'dark', 'system'));
exception when duplicate_object then null; end $$;

do $$ begin
  alter table profiles
    add constraint profiles_accent_check
    check (accent in ('burgundy', 'dusty-rose', 'soft-pink', 'soft-peach', 'cream'));
exception when duplicate_object then null; end $$;

do $$ begin
  alter table profiles
    add constraint profiles_language_check
    check (language in ('id', 'en'));
exception when duplicate_object then null; end $$;

-- Preferensi notifikasi & pengingat
alter table profiles add column if not exists notif_app boolean not null default true;
alter table profiles add column if not exists notif_bills boolean not null default true;
alter table profiles add column if not exists notif_budget boolean not null default true;
alter table profiles add column if not exists notif_recurring boolean not null default true;

-- Pelacakan permintaan penghapusan akun yang aman
alter table profiles add column if not exists deletion_requested_at timestamptz;

-- Pastikan RLS tetap aktif & data antar pengguna terisolasi
alter table profiles enable row level security;

drop policy if exists "profiles_select_own" on profiles;
create policy "profiles_select_own" on profiles
  for select using (id = (select auth.uid()));

drop policy if exists "profiles_insert_own" on profiles;
create policy "profiles_insert_own" on profiles
  for insert with check (id = (select auth.uid()));

drop policy if exists "profiles_update_own" on profiles;
create policy "profiles_update_own" on profiles
  for update using (id = (select auth.uid())) with check (id = (select auth.uid()));

grant select, insert, update on profiles to authenticated;

-- Bucket Supabase Storage untuk avatar (aman dijalankan berulang)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'janvera-avatars',
  'janvera-avatars',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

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

-- Fungsi aman untuk menghapus seluruh data keuangan milik pengguna sendiri
-- (Penghapusan baris auth.users permanen memerlukan Edge Function / Service Role di sisi server)
create or replace function public.request_my_account_deletion()
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Tidak terautentikasi';
  end if;

  update profiles
  set deletion_requested_at = now(), updated_at = now()
  where id = uid;
end $$;

grant execute on function public.request_my_account_deletion() to authenticated;
