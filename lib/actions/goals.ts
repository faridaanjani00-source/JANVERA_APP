"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isLocalMode } from "@/lib/runtime-mode";
import { getCurrentUser } from "@/lib/auth";
import { readDemoState, writeDemoState } from "@/lib/demo-state";
import type { ActionResult } from "@/lib/actions/types";

function paths() { ["/tabungan","/ringkasan"].forEach((p)=>revalidatePath(p)); }

export async function createGoal(input: { name: string; target_amount: number; target_date?: string | null; note?: string | null }): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Tidak terautentikasi" };
  const name = input.name.trim();
  const target_amount = Math.trunc(Number(input.target_amount));
  if (!name) return { ok: false, error: "Nama target wajib diisi" };
  if (!Number.isFinite(target_amount) || target_amount <= 0) return { ok: false, error: "Nominal target harus lebih dari 0" };
  const row = {
    id: randomUUID(), user_id: user.id, name, target_amount,
    target_date: input.target_date || null, note: input.note?.trim() || null,
    is_completed: false, created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  };
  if (await isLocalMode()) {
    const s = await readDemoState(); s.goals.push(row); await writeDemoState(s); paths(); return { ok: true };
  }
  const supabase = await createClient();
  const { error } = await supabase.from("savings_goals").insert(row);
  if (error) return { ok: false, error: error.message };
  paths(); return { ok: true };
}

export async function addGoalEntry(input: { goal_id: string; entry_type: "deposit"|"withdraw"; amount: number; note?: string | null }): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Tidak terautentikasi" };
  const amount = Math.trunc(Number(input.amount));
  if (!Number.isFinite(amount) || amount <= 0) return { ok: false, error: "Nominal harus lebih dari 0" };
  const entry = { id: randomUUID(), user_id: user.id, goal_id: input.goal_id, entry_type: input.entry_type, amount, note: input.note?.trim() || null, entry_at: new Date().toISOString(), created_at: new Date().toISOString() };

  if (await isLocalMode()) {
    const s = await readDemoState();
    const goal = s.goals.find((g)=>g.id===input.goal_id);
    if (!goal) return { ok: false, error: "Target tidak ditemukan" };
    const balance = s.goalEntries.filter((e)=>e.goal_id===goal.id).reduce((sum,e)=>sum + (e.entry_type==='deposit'?e.amount:-e.amount),0);
    if (input.entry_type === 'withdraw' && amount > balance) return { ok: false, error: "Saldo target tidak cukup untuk penarikan" };
    s.goalEntries.push(entry);
    const newBalance = balance + (input.entry_type==='deposit'?amount:-amount);
    goal.is_completed = newBalance >= goal.target_amount;
    goal.updated_at = new Date().toISOString();
    await writeDemoState(s); paths(); return { ok: true };
  }

  const supabase = await createClient();
  // balance check
  const { data: entries, error: eErr } = await supabase.from("savings_goal_entries").select("entry_type,amount").eq("goal_id", input.goal_id).eq("user_id", user.id);
  if (eErr) return { ok: false, error: eErr.message };
  const balance = (entries ?? []).reduce((sum, r) => {
    const row = r as { entry_type: string; amount: number | string };
    return sum + (row.entry_type === "deposit" ? Number(row.amount) : -Number(row.amount));
  }, 0);
  if (input.entry_type === 'withdraw' && amount > balance) return { ok: false, error: "Saldo target tidak cukup untuk penarikan" };
  const { error } = await supabase.from("savings_goal_entries").insert(entry);
  if (error) return { ok: false, error: error.message };
  const newBalance = balance + (input.entry_type==='deposit'?amount:-amount);
  const { data: goal } = await supabase.from("savings_goals").select("target_amount").eq("id", input.goal_id).eq("user_id", user.id).maybeSingle();
  if (goal) {
    const goalRow = goal as { target_amount: number | string };
    await supabase.from("savings_goals").update({
      is_completed: newBalance >= Number(goalRow.target_amount),
      updated_at: new Date().toISOString(),
    }).eq("id", input.goal_id).eq("user_id", user.id);
  }
  paths(); return { ok: true };
}

export async function deleteGoal(id: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Tidak terautentikasi" };
  if (await isLocalMode()) {
    const s = await readDemoState(); s.goals = s.goals.filter((g)=>g.id!==id); s.goalEntries = s.goalEntries.filter((e)=>e.goal_id!==id); await writeDemoState(s); paths(); return { ok: true };
  }
  const supabase = await createClient();
  const { error } = await supabase.from("savings_goals").delete().eq("id", id).eq("user_id", user.id);
  if (error) return { ok: false, error: error.message };
  paths(); return { ok: true };
}
