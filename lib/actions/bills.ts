"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isLocalMode } from "@/lib/runtime-mode";
import { getCurrentUser } from "@/lib/auth";
import { readDemoState, writeDemoState } from "@/lib/demo-state";
import type { ActionResult } from "@/lib/actions/types";

function paths(){ ["/tagihan","/ringkasan","/kalender"].forEach((p)=>revalidatePath(p)); }

export async function createBill(input: { name: string; amount: number; due_date: string; repeat_monthly: boolean; reminder_days: number; notes?: string | null }): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Tidak terautentikasi" };
  const name = input.name.trim();
  const amount = Math.trunc(Number(input.amount));
  if (!name) return { ok: false, error: "Nama tagihan wajib diisi" };
  if (!Number.isFinite(amount) || amount <= 0) return { ok: false, error: "Nominal harus lebih dari 0" };
  if (!input.due_date) return { ok: false, error: "Tanggal jatuh tempo wajib diisi" };
  const row = { id: randomUUID(), user_id: user.id, name, amount, due_date: input.due_date, repeat_monthly: !!input.repeat_monthly, reminder_days: Math.max(0, Math.trunc(Number(input.reminder_days)||0)), is_paid: false, paid_at: null, notes: input.notes?.trim() || null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
  if (await isLocalMode()) { const s = await readDemoState(); s.bills.push(row); await writeDemoState(s); paths(); return { ok:true }; }
  const supabase = await createClient();
  const { error } = await supabase.from("bills").insert(row);
  if (error) return { ok:false, error: error.message }; paths(); return { ok:true };
}

export async function setBillPaid(id: string, paid: boolean): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok:false, error:"Tidak terautentikasi" };
  if (await isLocalMode()) {
    const s = await readDemoState(); const b = s.bills.find((x)=>x.id===id); if(!b) return {ok:false,error:"Tagihan tidak ditemukan"};
    b.is_paid = paid; b.paid_at = paid ? new Date().toISOString() : null; b.updated_at = new Date().toISOString();
    // if monthly and paid, roll next due date forward (create next occurrence by moving due date)
    if (paid && b.repeat_monthly) {
      const d = new Date(`${b.due_date}T00:00:00Z`); d.setUTCMonth(d.getUTCMonth()+1);
      // keep a paid record by cloning as paid history? simpler: mark paid and also create next unpaid
      const next = { ...b, id: randomUUID(), due_date: d.toISOString().slice(0,10), is_paid:false, paid_at:null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
      s.bills.push(next);
    }
    await writeDemoState(s); paths(); return { ok:true };
  }
  const supabase = await createClient();
  const { data: bill, error: gErr } = await supabase.from("bills").select("*").eq("id",id).eq("user_id",user.id).maybeSingle();
  if (gErr || !bill) return { ok:false, error: gErr?.message || "Tagihan tidak ditemukan" };
  const { error } = await supabase.from("bills").update({ is_paid: paid, paid_at: paid ? new Date().toISOString() : null, updated_at: new Date().toISOString() }).eq("id",id).eq("user_id",user.id);
  if (error) return { ok:false, error: error.message };
  const billRow = bill as { repeat_monthly?: boolean; due_date?: string };
  if (paid && billRow.repeat_monthly && billRow.due_date) {
    const d = new Date(`${billRow.due_date}T00:00:00Z`); d.setUTCMonth(d.getUTCMonth()+1);
    await supabase.from("bills").insert({ ...bill, id: randomUUID(), due_date: d.toISOString().slice(0,10), is_paid:false, paid_at:null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() });
  }
  paths(); return { ok:true };
}

export async function deleteBill(id: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok:false, error:"Tidak terautentikasi" };
  if (await isLocalMode()) { const s = await readDemoState(); s.bills = s.bills.filter((b)=>b.id!==id); await writeDemoState(s); paths(); return {ok:true}; }
  const supabase = await createClient();
  const { error } = await supabase.from("bills").delete().eq("id",id).eq("user_id",user.id);
  if (error) return { ok:false, error: error.message }; paths(); return { ok:true };
}
