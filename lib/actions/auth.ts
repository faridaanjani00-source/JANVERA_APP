"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { DEMO_COOKIE, DEMO_STATE_COOKIE, isDemoMode } from "@/lib/demo";
import { createClient } from "@/lib/supabase/server";

export async function signOut(): Promise<void> {
  if (await isDemoMode()) {
    const store = await cookies();
    store.delete(DEMO_COOKIE);
    store.delete(DEMO_STATE_COOKIE);
    redirect("/login");
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signOut({ scope: "global" });
  if (error) {
    console.error("Gagal logout:", error.message);
  }
  redirect("/login");
}
