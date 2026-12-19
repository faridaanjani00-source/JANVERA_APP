"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isLocalMode } from "@/lib/runtime-mode";
import { getCurrentUser } from "@/lib/auth";
import { readDemoState, writeDemoState } from "@/lib/demo-state";
import type { ActionResult } from "@/lib/actions/types";
import { monthStartIso } from "@/lib/janvera";

export async function upsertBudget(input: { category_id: string; amount: number; month?: string }): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Tidak terautentikasi" };
  const amount = Math.trunc(Number(input.amount));
  if (!input.category_id) return { ok: false, error: "Kategori wajib dipilih" };
  if (!Number.isFinite(amount) || amount <= 0) return { ok: false, error: "Nominal anggaran harus lebih dari 0" };
  const month = input.month || monthStartIso();

  if (await isLocalMode()) {
    const s = await readDemoState();
    const idx = s.budgets.findIndex((b) => b.category_id === input.category_id && b.month === month);
    const row = {
      id: idx >= 0 ? s.budgets[idx].id : randomUUID(),
      user_id: user.id,
      month,
      category_id: input.category_id,
      amount,
      created_at: idx >= 0 ? s.budgets[idx].created_at : new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    if (idx >= 0) s.budgets[idx] = row; else s.budgets.push(row);
    await writeDemoState(s);
    revalidatePath("/anggaran"); revalidatePath("/ringkasan");
    return { ok: true };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("budgets").upsert({
    user_id: user.id, month, category_id: input.category_id, amount, updated_at: new Date().toISOString(),
  }, { onConflict: "user_id,month,category_id" });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/anggaran"); revalidatePath("/ringkasan");
  return { ok: true };
}

export async function deleteBudget(id: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Tidak terautentikasi" };
  if (await isLocalMode()) {
    const s = await readDemoState();
    s.budgets = s.budgets.filter((b) => b.id !== id);
    await writeDemoState(s);
    revalidatePath("/anggaran"); revalidatePath("/ringkasan");
    return { ok: true };
  }
  const supabase = await createClient();
  const { error } = await supabase.from("budgets").delete().eq("id", id).eq("user_id", user.id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/anggaran"); revalidatePath("/ringkasan");
  return { ok: true };
}
