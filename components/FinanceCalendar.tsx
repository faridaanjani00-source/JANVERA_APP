"use client";

import { useMemo, useState } from "react";
import { formatRupiah, toJakartaDateTimeLocal } from "@/lib/format";
import type { TransactionWithRelations } from "@/lib/queries";

export function FinanceCalendar({ transactions }: { transactions: TransactionWithRelations[] }) {
  const [cursor, setCursor] = useState(() => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), 1); });
  const [selected, setSelected] = useState<string | null>(null);

  const byDay = useMemo(() => {
    const map = new Map<string, TransactionWithRelations[]>();
    for (const t of transactions) {
      const local = toJakartaDateTimeLocal(t.transaction_at); // yyyy-mm-ddThh:mm
      const day = local.slice(0,10);
      const arr = map.get(day) ?? []; arr.push(t); map.set(day, arr);
    }
    return map;
  }, [transactions]);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const first = new Date(year, month, 1);
  const startDow = (first.getDay() + 6) % 7; // Monday=0
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: Array<{ date: string | null; day?: number }> = [];
  for (let i=0;i<startDow;i++) cells.push({ date: null });
  for (let d=1; d<=daysInMonth; d++) {
    const date = `${year}-${String(month+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
    cells.push({ date, day: d });
  }

  const selectedTx = selected ? (byDay.get(selected) ?? []) : [];
  const monthLabel = cursor.toLocaleDateString("id-ID", { month: "long", year: "numeric" });

  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <div className="janvera-card min-w-0 p-3 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[#2a1f1f]">{monthLabel}</h2>
          <div className="flex gap-2">
            <button type="button" className="janvera-btn-secondary !px-3 !py-1.5" onClick={()=>setCursor(new Date(year, month-1, 1))}>←</button>
            <button type="button" className="janvera-btn-secondary !px-3 !py-1.5" onClick={()=>setCursor(new Date(year, month+1, 1))}>→</button>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-7 gap-1 text-center text-[10px] font-medium text-[#7a6a6a] sm:gap-2 sm:text-xs">
          {['Sen','Sel','Rab','Kam','Jum','Sab','Min'].map((d)=><div key={d}>{d}</div>)}
        </div>
        <div className="mt-2 grid grid-cols-7 gap-1 sm:gap-2">
          {cells.map((c, idx) => {
             if (!c.date) return <div key={idx} className="h-14 rounded-lg bg-transparent sm:h-20 sm:rounded-xl" />;
            const items = byDay.get(c.date) ?? [];
            const income = items.filter((t)=>t.type==='income').reduce((s,t)=>s+Number(t.amount),0);
            const expense = items.filter((t)=>t.type==='expense').reduce((s,t)=>s+Number(t.amount),0);
            const active = selected === c.date;
            return (
              <button type="button" key={c.date} onClick={()=>setSelected(c.date)}
                 className={`h-14 rounded-lg border p-1.5 text-left transition sm:h-20 sm:rounded-xl sm:p-2 ${active ? "border-[#8f2436] bg-[#fff7f6]" : "border-[#efe3e1] bg-white hover:bg-[#fcf8f7]"}`}>
                <div className="text-xs font-semibold text-[#4a3a3a]">{c.day}</div>
                <div className="mt-2 space-y-1">
                  {income > 0 && <div className="h-1.5 w-full rounded-full bg-emerald-400" />}
                  {expense > 0 && <div className="h-1.5 w-full rounded-full bg-[#c94a5a]" />}
                </div>
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex gap-4 text-xs text-[#7a6a6a]"><span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-400" />Pemasukan</span><span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#c94a5a]" />Pengeluaran</span></div>
      </div>

      <div className="janvera-card min-w-0 p-4 sm:p-5">
        <h2 className="text-base font-semibold text-[#2a1f1f]">Detail Tanggal</h2>
        <p className="mt-1 text-sm text-[#7a6a6a]">{selected ? selected.split("-").reverse().join("/") : "Pilih tanggal pada kalender."}</p>
        {selected && (
          <>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-emerald-50 p-3"><p className="text-xs text-emerald-700">Pemasukan</p><p className="mt-1 font-semibold text-emerald-800">{formatRupiah(selectedTx.filter(t=>t.type==='income').reduce((s,t)=>s+Number(t.amount),0)) || "Rp 0,-"}</p></div>
              <div className="rounded-xl bg-red-50 p-3"><p className="text-xs text-red-700">Pengeluaran</p><p className="mt-1 font-semibold text-red-800">{formatRupiah(selectedTx.filter(t=>t.type==='expense').reduce((s,t)=>s+Number(t.amount),0)) || "Rp 0,-"}</p></div>
            </div>
            <div className="mt-4 space-y-2">
              {selectedTx.length === 0 ? <p className="text-sm text-[#7a6a6a]">Tidak ada transaksi.</p> : selectedTx.map((t)=> (
                <div key={t.id} className="flex items-center justify-between rounded-xl border border-[#efe3e1] px-3 py-2 text-sm">
                  <div>
                    <p className="font-medium text-[#2a1f1f]">{t.categories?.name ?? '-'}</p>
                    <p className="text-xs text-[#7a6a6a]">{t.accounts?.name ?? '-'} {t.note ? `• ${t.note}` : ''}</p>
                  </div>
                  <p className={t.type==='income' ? 'font-semibold text-emerald-700' : 'font-semibold text-[#8f2436]'}>{t.type==='income'?'+':'-'}{formatRupiah(Number(t.amount))}</p>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
