"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isLocalMode } from "@/lib/runtime-mode";
import { getCurrentUser } from "@/lib/auth";
import { readDemoState, writeDemoState } from "@/lib/demo-state";
import type { ActionResult } from "@/lib/actions/types";
import { addFrequency, todayIsoJakarta, type RecurringFrequency } from "@/lib/janvera";

function paths(){ ["/ringkasan","/transaksi","/pemasukan","/kalender"].forEach((p)=>revalidatePath(p)); }

export async function createRecurring(input: { type: "income"|"expense"; amount: number; account_id: string; category_id: string; note?: string|null; frequency: RecurringFrequency; start_date: string; }): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok:false, error:"Tidak terautentikasi" };
  const amount = Math.trunc(Number(input.amount));
  if (!Number.isFinite(amount) || amount <= 0) return { ok:false, error:"Nominal harus lebih dari 0" };
  if (!input.account_id || !input.category_id) return { ok:false, error:"Sumber dana dan kategori wajib dipilih" };
  const row = { id: randomUUID(), user_id: user.id, type: input.type, amount, account_id: input.account_id, category_id: input.category_id, note: input.note?.trim()||null, frequency: input.frequency, start_date: input.start_date, next_run_date: input.start_date, last_run_date: null as string|null, is_active: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
  if (await isLocalMode()) { const s=await readDemoState(); s.recurring.push(row); await writeDemoState(s); paths(); return {ok:true}; }
  const supabase = await createClient();
  const { error } = await supabase.from("recurring_transactions").insert(row);
  if (error) return { ok:false, error: error.message }; paths(); return { ok:true };
}

export async function setRecurringActive(id: string, active: boolean): Promise<ActionResult> {
  const user = await getCurrentUser(); if (!user) return {ok:false,error:"Tidak terautentikasi"};
  if (await isLocalMode()) { const s=await readDemoState(); const r=s.recurring.find(x=>x.id===id); if(!r) return {ok:false,error:"Jadwal tidak ditemukan"}; r.is_active=active; r.updated_at=new Date().toISOString(); await writeDemoState(s); paths(); return {ok:true}; }
  const supabase = await createClient(); const { error } = await supabase.from("recurring_transactions").update({ is_active: active, updated_at: new Date().toISOString() }).eq("id",id).eq("user_id",user.id);
  if (error) return {ok:false,error:error.message}; paths(); return {ok:true};
}

export async function deleteRecurring(id: string): Promise<ActionResult> {
  const user = await getCurrentUser(); if (!user) return {ok:false,error:"Tidak terautentikasi"};
  if (await isLocalMode()) { const s=await readDemoState(); s.recurring=s.recurring.filter(x=>x.id!==id); await writeDemoState(s); paths(); return {ok:true}; }
  const supabase = await createClient(); const { error } = await supabase.from("recurring_transactions").delete().eq("id",id).eq("user_id",user.id);
  if (error) return {ok:false,error:error.message}; paths(); return {ok:true};
}

/** Jalankan transaksi berulang yang jatuh tempo (idempotent: next_run_date dimajukan). */
export async function processDueRecurring(): Promise<void> {
  const user = await getCurrentUser(); if (!user) return;
  const today = todayIsoJakarta();
  try {
    if (await isLocalMode()) {
      const s = await readDemoState();
      let changed = false;
      for (const r of s.recurring) {
        if (!r.is_active) continue;
        let guard = 0;
        while (r.next_run_date <= today && guard < 31) {
          s.customTransactions.push({
            id: randomUUID(), user_id: user.id, type: r.type, amount: r.amount,
            account_id: r.account_id, category_id: r.category_id,
            transaction_at: `${r.next_run_date}T08:00:00+07:00`,
            note: r.note ? `${r.note} (otomatis)` : "Transaksi berulang otomatis",
            created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
            accounts: null, categories: null,
          });
          r.last_run_date = r.next_run_date;
          r.next_run_date = addFrequency(r.next_run_date, r.frequency);
          r.updated_at = new Date().toISOString();
          changed = true; guard++;
        }
      }
      if (changed) await writeDemoState(s);
      return;
    }

    const supabase = await createClient();
    const { data: due } = await supabase.from("recurring_transactions").select("*").eq("user_id", user.id).eq("is_active", true).lte("next_run_date", today);
    for (const r of (due ?? []) as import("@/lib/janvera").RecurringTransaction[]) {
      let next = r.next_run_date as string;
      let guard = 0;
      while (next <= today && guard < 31) {
        const note = (r.note ? `${r.note} (otomatis)` : "Transaksi berulang otomatis") as string;
        const txAt = `${next}T08:00:00+07:00`;
        const { data: exists } = await supabase.from("transactions").select("id").eq("user_id", user.id).eq("type", r.type).eq("amount", r.amount).eq("account_id", r.account_id).eq("category_id", r.category_id).eq("transaction_at", txAt).eq("note", note).limit(1);
        if (!exists || exists.length === 0) {
          await supabase.from("transactions").insert({ user_id: user.id, type: r.type, amount: r.amount, account_id: r.account_id, category_id: r.category_id, transaction_at: txAt, note });
        }
        const last = next;
        next = addFrequency(next, r.frequency);
        await supabase.from("recurring_transactions").update({ last_run_date: last, next_run_date: next, updated_at: new Date().toISOString() }).eq("id", r.id).eq("user_id", user.id);
        guard++;
      }
    }
  } catch {
    // Tabel recurring belum ada / belum siap: abaikan agar fitur lama tetap jalan.
  }
}
