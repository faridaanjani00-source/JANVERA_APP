/**
 * Cek apakah project Supabase sudah memiliki tabel aplikasi.
 *
 * Dipakai supaya aplikasi tetap bisa dibuka (mode lokal) ketika schema.sql
 * belum dijalankan, koneksi bermasalah, atau env Supabase belum diisi.
 * Tidak boleh mengimpor `next/headers` agar bisa dipakai dari proxy.
 */

const CACHE_MS = 60_000;

let cached: { ready: boolean; expiresAt: number } | null = null;

function getConfig(): { url: string; key: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) return null;
  return { url: url.replace(/\/$/, ""), key };
}

export async function isSupabaseReady(): Promise<boolean> {
  const config = getConfig();
  if (!config) return false;

  const now = Date.now();
  if (cached && cached.expiresAt > now) return cached.ready;

  let ready = false;
  try {
    const response = await fetch(
      `${config.url}/rest/v1/profiles?select=id&limit=1`,
      {
        headers: {
          apikey: config.key,
          Authorization: `Bearer ${config.key}`,
        },
        cache: "no-store",
      },
    );

    // PGRST205 (404) berarti tabel belum dibuat. Status lain (termasuk 401
    // karena RLS) berarti schema sudah ada.
    ready = response.status !== 404 && response.status < 500;
  } catch {
    ready = false;
  }

  cached = { ready, expiresAt: now + CACHE_MS };
  return ready;
}
