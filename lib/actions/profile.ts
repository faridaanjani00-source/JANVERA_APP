"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isLocalMode } from "@/lib/runtime-mode";
import { getCurrentUser } from "@/lib/auth";
import { readDemoState, writeDemoState } from "@/lib/demo-state";
import type { ActionResult } from "@/lib/actions/types";

export async function updateProfile(input: {
  full_name: string;
  avatar_id: string;
  avatar_url?: string | null;
  tagline?: string | null;
}): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Tidak terautentikasi" };
  const full_name = input.full_name.trim().slice(0, 80) || "Pengguna JANVÉRA";
  const avatar_id = input.avatar_id || "coin";
  const avatar_url = input.avatar_url?.slice(0, 2_000_000) ?? null; // allow data URL
  const tagline = input.tagline?.trim().slice(0, 120) || null;

  if (await isLocalMode()) {
    const s = await readDemoState();
    s.profile = { ...s.profile, full_name, avatar_id, avatar_url, tagline, id: user.id };
    await writeDemoState(s);
    revalidatePath("/", "layout");
    return { ok: true };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").upsert({
    id: user.id,
    full_name,
    avatar_id,
    avatar_url,
    tagline,
    updated_at: new Date().toISOString(),
  });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}
