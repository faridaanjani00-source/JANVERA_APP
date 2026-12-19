"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createRecurring, setRecurringActive, deleteRecurring } from "@/lib/actions/recurring";
import { MoneyInput } from "@/components/MoneyInput";
import type { AccountBalance, Category, TransactionType } from "@/lib/queries";
import type { RecurringTransaction, RecurringFrequency } from "@/lib/janvera";
import { formatRupiah } from "@/lib/format";

const FREQ: Record<RecurringFrequency,string> = { daily:'Harian', weekly:'Mingguan', monthly:'Bulanan', yearly:'Tahunan' };

export function RecurringManager({ type, accounts, categories, items }: { type: TransactionType; accounts: AccountBalance[]; categories: Category[]; items: RecurringTransaction[] }) {
  const router = useRouter();
  const [amount, setAmount] = useState("");
  const [accountId, setAccountId] = useState(accounts.find(a=>a.is_active)?.id ?? "");
  const [categoryId, setCategoryId] = useState(categories.filter(c=>c.type===type)[0]?.id ?? "");
  const [frequency, setFrequency] = useState<RecurringFrequency>("monthly");
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0,10));
  const [note, setNote] = useState("");
  const [error, setError] = useState<string|null>(null);
  const [saving, setSaving] = useState(false);

  async function create(e: React.FormEvent) {
    e.preventDefault(); setSaving(true); setError(null);
    const res = await createRecurring({ type, amount: Number(amount||0), account_id: accountId, category_id: categoryId, note, frequency, start_date: startDate });
    setSaving(false);
    if (!res.ok) { setError(res.error); return; }
    setAmount(""); setNote(""); router.refresh();
  }

  async function toggle(id: string, active: boolean) { const r = await setRecurringActive(id, active); if(!r.ok) setError(r.error); router.refresh(); }
  async function remove(id: string) { if(!confirm('Hapus jadwal ini?')) return; const r = await deleteRecurring(id); if(!r.ok) setError(r.error); router.refresh(); }

  const visible = items.filter(i=>i.type===type);

  return (
    <div className="janvera-card p-5 mt-6">
      <h2 className="text-base font-semibold text-[#2a1f1f]">Transaksi Berulang</h2>
      <p className="mt-1 text-sm text-[#7a6a6a]">Otomatis catat transaksi rutin sesuai jadwal (diproses saat Anda membuka aplikasi).</p>
      <form onSubmit={create} className="mt-4 grid gap-3 sm:grid-cols-2">
        <div><label className="janvera-label">Nominal</label><MoneyInput value={amount} onChange={setAmount} /></div>
        <div><label className="janvera-label">Sumber dana</label><select value={accountId} onChange={e=>setAccountId(e.target.value)} className="janvera-input">{accounts.filter(a=>a.is_active).map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
        <div><label className="janvera-label">Kategori</label><select value={categoryId} onChange={e=>setCategoryId(e.target.value)} className="janvera-input">{categories.filter(c=>c.type===type).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
        <div><label className="janvera-label">Frekuensi</label><select value={frequency} onChange={e=>setFrequency(e.target.value as RecurringFrequency)} className="janvera-input">{Object.entries(FREQ).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></div>
        <div><label className="janvera-label">Mulai tanggal</label><input type="date" value={startDate} onChange={e=>setStartDate(e.target.value)} className="janvera-input" /></div>
        <div><label className="janvera-label">Catatan</label><input value={note} onChange={e=>setNote(e.target.value)} className="janvera-input" placeholder="Opsional" /></div>
        {error && <p className="sm:col-span-2 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <div className="sm:col-span-2"><button type="submit" disabled={saving} className="janvera-btn-primary">{saving?"Menyimpan...":"Tambah Jadwal"}</button></div>
      </form>

      <div className="mt-4 space-y-2">
        {visible.length === 0 ? <p className="text-sm text-[#7a6a6a]">Belum ada jadwal.</p> : visible.map((r) => (
          <div key={r.id} className="flex flex-col items-stretch justify-between gap-2 rounded-xl border border-[#efe3e1] px-3 py-3 text-sm sm:flex-row sm:items-center">
            <div className="min-w-0">
              <p className="font-medium text-[#2a1f1f]">{formatRupiah(r.amount)} • {FREQ[r.frequency]}</p>
              <p className="text-xs text-[#7a6a6a]">Berikutnya: {r.next_run_date.split('-').reverse().join('/')} {r.note ? `• ${r.note}` : ''} {!r.is_active ? '• (nonaktif)' : ''}</p>
            </div>
            <div className="flex flex-wrap gap-2 sm:shrink-0">
              <button type="button" onClick={()=>toggle(r.id, !r.is_active)} className="janvera-btn-secondary min-h-10 !px-3 !py-1.5 !text-xs">{r.is_active ? 'Nonaktifkan' : 'Aktifkan'}</button>
              <button type="button" onClick={()=>remove(r.id)} className="min-h-10 px-2 text-xs text-[#8f2436] underline">Hapus</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
