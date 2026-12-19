"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createBill, setBillPaid, deleteBill } from "@/lib/actions/bills";
import { formatRupiah } from "@/lib/format";
import { MoneyInput } from "@/components/MoneyInput";
import type { Bill } from "@/lib/janvera";
import { billStatus } from "@/lib/janvera";

const STATUS_LABEL: Record<string, { label: string; cls: string }> = {
  paid: { label: "Sudah dibayar", cls: "bg-emerald-50 text-emerald-700" },
  overdue: { label: "Terlambat", cls: "bg-red-50 text-red-700" },
  due_soon: { label: "Segera jatuh tempo", cls: "bg-amber-50 text-amber-700" },
  upcoming: { label: "Belum dibayar", cls: "bg-[#f6eeee] text-[#4a3a3a]" },
};

export function BillManager({ bills }: { bills: Bill[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [repeatMonthly, setRepeatMonthly] = useState(true);
  const [reminderDays, setReminderDays] = useState("3");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function create(e: React.FormEvent) {
    e.preventDefault(); setSaving(true); setError(null);
    const res = await createBill({ name, amount: Number(amount||0), due_date: dueDate, repeat_monthly: repeatMonthly, reminder_days: Number(reminderDays||0) });
    setSaving(false);
    if (!res.ok) { setError(res.error); return; }
    setName(""); setAmount(""); setDueDate(""); router.refresh();
  }

  async function toggle(b: Bill) {
    const res = await setBillPaid(b.id, !b.is_paid);
    if (!res.ok) setError(res.error);
    router.refresh();
  }
  async function remove(id: string) {
    if (!confirm("Hapus tagihan ini?")) return;
    const res = await deleteBill(id);
    if (!res.ok) setError(res.error);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <form onSubmit={create} className="janvera-card p-5 space-y-4">
        <h2 className="text-base font-semibold text-[#2a1f1f]">Tambah Tagihan</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="janvera-label">Nama tagihan</label><input value={name} onChange={(e)=>setName(e.target.value)} className="janvera-input" placeholder="Contoh: Listrik" required /></div>
          <div><label className="janvera-label">Nominal</label><MoneyInput value={amount} onChange={setAmount} /></div>
          <div><label className="janvera-label">Jatuh tempo</label><input type="date" value={dueDate} onChange={(e)=>setDueDate(e.target.value)} className="janvera-input" required /></div>
          <div><label className="janvera-label">Ingatkan (hari sebelum)</label><input type="number" min={0} max={60} value={reminderDays} onChange={(e)=>setReminderDays(e.target.value)} className="janvera-input" /></div>
        </div>
        <label className="flex items-center gap-2 text-sm text-[#4a3a3a]"><input type="checkbox" checked={repeatMonthly} onChange={(e)=>setRepeatMonthly(e.target.checked)} /> Ulangi setiap bulan</label>
        {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <button type="submit" disabled={saving} className="janvera-btn-primary">{saving?"Menyimpan...":"Simpan Tagihan"}</button>
      </form>

      <div className="janvera-card p-5">
        <h2 className="text-base font-semibold text-[#2a1f1f]">Daftar Tagihan</h2>
        <div className="mt-4 space-y-3">
          {bills.length === 0 ? <p className="text-sm text-[#7a6a6a]">Belum ada tagihan.</p> : bills.map((b) => {
            const st = billStatus(b);
            const meta = STATUS_LABEL[st];
            return (
              <div key={b.id} className="flex flex-col items-stretch justify-between gap-3 rounded-xl border border-[#efe3e1] p-4 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <p className="font-medium text-[#2a1f1f]">{b.name}</p>
                  <p className="text-sm text-[#7a6a6a]">{formatRupiah(b.amount)} • jatuh tempo {b.due_date.split("-").reverse().join("/")}{b.repeat_monthly ? " • bulanan" : ""}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${meta.cls}`}>{meta.label}</span>
                  <button type="button" onClick={()=>toggle(b)} className="janvera-btn-secondary min-h-10 !px-3 !py-1.5 !text-xs">{b.is_paid?"Tandai belum bayar":"Tandai dibayar"}</button>
                  <button type="button" onClick={()=>remove(b.id)} className="min-h-10 px-2 text-xs text-[#8f2436] underline">Hapus</button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}


