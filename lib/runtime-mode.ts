import { cookies } from "next/headers";
import { DEMO_COOKIE } from "@/lib/demo";
import { isSupabaseReady } from "@/lib/supabase/availability";

/**
 * Mode lokal dipakai ketika pengguna memilih Mode Demo ATAU ketika Supabase
 * belum siap dipakai (tabel belum dibuat / env belum diisi / jaringan error).
 * Dengan begitu semua halaman tetap bisa dibuka dan tidak melempar error.
 */
export async function isLocalMode(): Promise<boolean> {
  const store = await cookies();
  if (store.get(DEMO_COOKIE)?.value === "1") return true;
  return !(await isSupabaseReady());
}
