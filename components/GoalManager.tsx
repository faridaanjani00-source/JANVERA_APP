"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createGoal, addGoalEntry, deleteGoal } from "@/lib/actions/goals";
import { formatRupiah, formatDateTime } from "@/lib/format";
import { MoneyInput } from "@/components/MoneyInput";
import type { SavingsGoal, SavingsGoalEntry } from "@/lib/janvera";

function sumEntries(entries: SavingsGoalEntry[]) {
  return entries.reduce((s, e) => s + (e.entry_type === "deposit" ? e.amount : -e.amount), 0);
}

export function GoalManager({ goals, entries }: { goals: SavingsGoal[]; entries: SavingsGoalEntry[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [amounts, setAmounts] = useState<Record<string, string>>({});

  async function create(e: React.FormEvent) {
    e.preventDefault(); setSaving(true); setError(null);
    const res = await createGoal({ name, target_amount: Number(target||0), target_date: targetDate || null, note });
    setSaving(false);
    if (!res.ok) { setError(res.error); return; }
    setName(""); setTarget(""); setTargetDate(""); setNote(""); router.refresh();
  }

  async function mutate(goalId: string, entry_type: "deposit"|"withdraw") {
    setError(null);
    const amount = Number(amounts[goalId] || 0);
    const res = await addGoalEntry({ goal_id: goalId, entry_type, amount });
    if (!res.ok) { setError(res.error); return; }
    setAmounts((p)=>({ ...p, [goalId]: "" })); router.refresh();
  }

  async function remove(id: string) {
    if (!confirm("Hapus target tabungan ini beserta riwayatnya?")) return;
    const res = await deleteGoal(id);
    if (!res.ok) setError(res.error);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <form onSubmit={create} className="janvera-card p-5 space-y-4">
        <h2 className="text-base font-semibold text-[#2a1f1f]">Buat Target Tabungan</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="janvera-label">Nama target</label><input value={name} onChange={(e)=>setName(e.target.value)} className="janvera-input" placeholder="Contoh: Dana pendidikan" required /></div>
          <div><label className="janvera-label">Nominal target</label><MoneyInput value={target} onChange={setTarget} /></div>
          <div><label className="janvera-label">Tanggal target (opsional)</label><input type="date" value={targetDate} onChange={(e)=>setTargetDate(e.target.value)} className="janvera-input" /></div>
          <div><label className="janvera-label">Catatan (opsional)</label><input value={note} onChange={(e)=>setNote(e.target.value)} className="janvera-input" placeholder="Catatan" /></div>
        </div>
        {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <button type="submit" disabled={saving} className="janvera-btn-primary">{saving?"Menyimpan...":"Tambah Target"}</button>
      </form>

      <div className="space-y-4">
        {goals.length === 0 ? <div className="janvera-card p-6 text-sm text-[#7a6a6a]">Belum ada target tabungan. Buat target pertama Anda.</div> : goals.map((g) => {
          const goalEntries = entries.filter((e)=>e.goal_id===g.id).sort((a,b)=>+new Date(b.entry_at)-+new Date(a.entry_at));
          const balance = sumEntries(goalEntries);
          const pct = g.target_amount > 0 ? Math.min(100, (balance / g.target_amount) * 100) : 0;
          const done = balance >= g.target_amount;
          return (
            <div key={g.id} className="janvera-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                <div className="flex flex-wrap items-center gap-2">
                     <h3 className="break-words text-lg font-semibold text-[#2a1f1f]">{g.name}</h3>
                    {done && <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">Tercapai</span>}
                  </div>
                  <p className="mt-1 text-sm text-[#7a6a6a]">Target {formatRupiah(g.target_amount)} {g.target_date ? `• ${g.target_date.split("-").reverse().join("/")}` : ""}</p>
                  {g.note && <p className="text-xs text-[#8a7a7a]">{g.note}</p>}
                </div>
                <button type="button" onClick={()=>remove(g.id)} className="text-xs text-[#8f2436] underline">Hapus</button>
              </div>
              <div className="mt-4">
                <div className="mb-1 flex justify-between text-sm"><span className="font-medium text-[#4a3a3a]">Terkumpul {formatRupiah(balance) || "Rp 0,-"}</span><span className="text-[#7a6a6a]">{Math.round(pct)}%</span></div>
                <div className="h-2.5 w-full rounded-full bg-[#f3eaea]"><div className="h-2.5 rounded-full bg-[#8f2436]" style={{width:`${pct}%`}} /></div>
                <p className="mt-1 text-xs text-[#7a6a6a]">Sisa {formatRupiah(Math.max(0, g.target_amount-balance)) || "Rp 0,-"}</p>
              </div>

              <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
                <div className="flex-1">
                  <label className="janvera-label">Nominal</label>
                  <MoneyInput value={amounts[g.id] ?? ""} onChange={(v)=>setAmounts((p)=>({ ...p, [g.id]: v }))} />
                </div>
                <button type="button" onClick={()=>mutate(g.id, "deposit")} className="janvera-btn-primary w-full sm:w-auto">+ Tambah Dana</button>
                <button type="button" onClick={()=>mutate(g.id, "withdraw")} className="janvera-btn-secondary w-full sm:w-auto">Tarik Dana</button>
              </div>

              <div className="mt-4">
                <p className="text-sm font-medium text-[#4a3a3a]">Riwayat</p>
                {goalEntries.length === 0 ? <p className="mt-1 text-xs text-[#7a6a6a]">Belum ada riwayat.</p> : (
                  <ul className="mt-2 space-y-2">
                    {goalEntries.slice(0,6).map((e)=> (
                      <li key={e.id} className="flex items-center justify-between rounded-xl bg-[#fbf7f6] px-3 py-2 text-sm">
                        <span className="text-[#5a4a4a]">{e.entry_type === "deposit" ? "Setor" : "Tarik"} • {formatDateTime(e.entry_at)}</span>
                        <span className={e.entry_type === "deposit" ? "font-semibold text-emerald-700" : "font-semibold text-[#8f2436]"}>
                          {e.entry_type === "deposit" ? "+" : "-"}{formatRupiah(e.amount)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

