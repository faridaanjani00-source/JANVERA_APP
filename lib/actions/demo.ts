"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DEMO_COOKIE, DEMO_EMAIL, DEMO_PASSWORD, DEMO_STATE_COOKIE } from "@/lib/demo";

async function enableLocalDemo(): Promise<void> {
  const store = await cookies();
  store.set(DEMO_COOKIE, "1", {
    httpOnly: true,
    path: "/",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function enterDemoMode(): Promise<void> {
  await enableLocalDemo();
  redirect("/ringkasan");
}

/**
 * Tombol "Coba Akun Demo": memakai akun Supabase bila sudah di-seed,
 * otherwise jatuh ke mode demo lokal. Password tidak pernah dikirim ke client.
 */
export async function demoSignIn(): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: DEMO_EMAIL,
    password: DEMO_PASSWORD,
  });
  if (error) await enableLocalDemo();
  redirect("/ringkasan");
}

export async function resetDemoData(): Promise<void> {
  const store = await cookies();
  store.delete(DEMO_STATE_COOKIE);
  redirect("/ringkasan");
}
