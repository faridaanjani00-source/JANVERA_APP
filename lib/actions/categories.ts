"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { isLocalMode } from "@/lib/runtime-mode";
import { readDemoState, writeDemoState } from "@/lib/demo-state";
import { DEMO_USER_ID } from "@/lib/demo";
import type { Category, TransactionType } from "@/lib/queries";
import type { ActionResult } from "@/lib/actions/types";

export const CATEGORY_ICONS = [
  "🍜", "🚌", "🛍️", "🧾", "💊", "📚", "🎬", "🏠", "👨‍👩‍👧", "🏃", "✨",
  "🪙", "🎁", "🐾", "💻", "☕", "🌱", "🧳", "🎮", "💇", "🔧", "📦",
] as const;

export async function createCategory(input: {
  name: string;
  type: TransactionType;
  icon: string;
}): Promise<ActionResult & { category?: Category }> {
  const name = input.name.trim().slice(0, 40);
  if (!name) return { ok: false, error: "Nama kategori wajib diisi." };
  if (input.type !== "expense" && input.type !== "income") {
    return { ok: false, error: "Jenis kategori tidak valid." };
  }
  const icon = CATEGORY_ICONS.includes(input.icon as (typeof CATEGORY_ICONS)[number])
    ? input.icon
    : "✨";

  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Tidak terautentikasi" };

  if (await isLocalMode()) {
    const state = await readDemoState();
    if (state.customCategories.some((c) => c.name.toLowerCase() === name.toLowerCase() && c.type === input.type)) {
      return { ok: false, error: "Kategori dengan nama itu sudah ada." };
    }
    const category: Category = {
      id: randomUUID(),
      user_id: DEMO_USER_ID,
      name,
      type: input.type,
      sort_order: 100 + state.customCategories.length,
      icon,
    };
    state.customCategories.push(category);
    await writeDemoState(state);
    revalidatePath("/transaksi");
    revalidatePath("/pengeluaran");
    return { ok: true, category };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .insert({ user_id: user.id, name, type: input.type, sort_order: 100, icon })
    .select("id, user_id, name, type, sort_order, icon")
    .single();

  if (error) {
    // Kolom icon belum tersedia: simpan tanpa ikon.
    if ((error.message ?? "").toLowerCase().includes("column")) {
      const legacy = await supabase
        .from("categories")
        .insert({ user_id: user.id, name, type: input.type, sort_order: 100 })
        .select("id, user_id, name, type, sort_order")
        .single();
      if (legacy.error) return { ok: false, error: legacy.error.message };
      return { ok: true, category: { ...(legacy.data as Category), icon } };
    }
    return { ok: false, error: error.message };
  }

  revalidatePath("/transaksi");
  revalidatePath("/pengeluaran");
  revalidatePath("/pemasukan");
  return { ok: true, category: data as Category };
}
