"use client";

import { useMemo, useState } from "react";
import { formatRupiah, formatDateTime } from "@/lib/format";
import type { TransactionWithRelations } from "@/lib/queries";
import { JanveraLogoMark } from "@/components/brand/JanveraLogo";

function downloadCsv(filename: string, rows: string[][]) {
  const bom = "\uFEFF";
  const csv = rows.map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob([bom + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

export function ReportView({ transactions, defaultStart, defaultEnd }: { transactions: TransactionWithRelations[]; defaultStart: string; defaultEnd: string; }) {
  const [start, setStart] = useState(defaultStart);
  const [end, setEnd] = useState(defaultEnd);

  const filtered = useMemo(() => {
    const s = new Date(`${start}T00:00:00+07:00`).getTime();
    const e = new Date(`${end}T23:59:59+07:00`).getTime();
    return transactions.filter((t) => {
      const time = new Date(t.transaction_at).getTime();
      return time >= s && time <= e;
    }).sort((a,b)=>+new Date(a.transaction_at)-+new Date(b.transaction_at));
  }, [transactions, start, end]);

  const income = filtered.filter(t=>t.type==='income').reduce((s,t)=>s+Number(t.amount),0);
  const expense = filtered.filter(t=>t.type==='expense').reduce((s,t)=>s+Number(t.amount),0);
  const net = income - expense;

  const byCategory = useMemo(() => {
    const map = new Map<string, { income: number; expense: number }>();
    for (const t of filtered) {
      const name = t.categories?.name ?? 'Lain-lain';
      const row = map.get(name) ?? { income: 0, expense: 0 };
      row[t.type] += Number(t.amount);
      map.set(name, row);
    }
    return [...map.entries()].map(([name,v])=>({name, ...v})).sort((a,b)=>(b.expense+b.income)-(a.expense+a.income));
  }, [filtered]);

  function exportExcel() {
    const rows = [
      ["Laporan Keuangan JANVÉRA"],
      ["Periode", `${start} s/d ${end}`],
      [],
      ["Tanggal", "Tipe", "Kategori", "Sumber Dana", "Nominal", "Catatan"],
      ...filtered.map((t)=>[
        formatDateTime(t.transaction_at),
        t.type === 'income' ? 'Pemasukan' : 'Pengeluaran',
        t.categories?.name ?? '-',
        t.accounts?.name ?? '-',
        String(Number(t.amount)),
        t.note ?? '',
      ]),
      [],
      ["Total Pemasukan", String(income)],
      ["Total Pengeluaran", String(expense)],
      ["Saldo Akhir (Periode)", String(net)],
    ];
    downloadCsv(`Laporan-JANVERA-${start}-sd-${end}.csv`, rows);
  }

  return (
    <div className="space-y-6">
      <div className="janvera-card p-5 print:hidden">
        <div className="grid gap-4 sm:grid-cols-3">
          <div><label className="janvera-label">Dari tanggal</label><input type="date" value={start} onChange={(e)=>setStart(e.target.value)} className="janvera-input" /></div>
          <div><label className="janvera-label">Sampai tanggal</label><input type="date" value={end} onChange={(e)=>setEnd(e.target.value)} className="janvera-input" /></div>
          <div className="flex items-end gap-2">
            <button type="button" onClick={()=>window.print()} className="janvera-btn-primary">Unduh PDF (Cetak)</button>
            <button type="button" onClick={exportExcel} className="janvera-btn-secondary">Unduh Excel (CSV)</button>
          </div>
        </div>
      </div>

      <div className="janvera-card p-6" id="report-area">
        <div className="flex items-start justify-between gap-4 border-b border-[#efe3e1] pb-4">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-[#6f1d2a] p-2 print:bg-[#6f1d2a]"><JanveraLogoMark className="h-10 w-10" /></div>
            <div>
              <p className="text-xl font-semibold tracking-[0.16em] text-[#6f1d2a]">JANVÉRA</p>
              <p className="text-sm text-[#7a6a6a]">Keuangan Terarah, Hidup Lebih Bermakna.</p>
            </div>
          </div>
          <div className="text-right text-sm text-[#5a4a4a]">
            <p className="font-semibold text-[#2a1f1f]">Laporan Keuangan</p>
            <p>Periode: {start.split('-').reverse().join('/')} s/d {end.split('-').reverse().join('/')}</p>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-emerald-50 p-4"><p className="text-xs text-emerald-700">Total Pemasukan</p><p className="mt-1 text-lg font-bold text-emerald-800">{formatRupiah(income) || 'Rp 0,-'}</p></div>
          <div className="rounded-xl bg-red-50 p-4"><p className="text-xs text-red-700">Total Pengeluaran</p><p className="mt-1 text-lg font-bold text-red-800">{formatRupiah(expense) || 'Rp 0,-'}</p></div>
          <div className="rounded-xl bg-[#fbf3f2] p-4"><p className="text-xs text-[#6f1d2a]">Saldo Akhir (Periode)</p><p className="mt-1 text-lg font-bold text-[#6f1d2a]">{formatRupiah(net) || 'Rp 0,-'}</p></div>
        </div>

        <div className="mt-6">
          <h3 className="text-base font-semibold text-[#2a1f1f]">Ringkasan per Kategori</h3>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-[#efe3e1] text-left text-[#7a6a6a]"><th className="py-2 pr-3">Kategori</th><th className="py-2 pr-3">Pemasukan</th><th className="py-2 pr-3">Pengeluaran</th></tr></thead>
              <tbody>
                {byCategory.length === 0 ? <tr><td className="py-3 text-[#7a6a6a]" colSpan={3}>Tidak ada data.</td></tr> : byCategory.map((r)=> (
                  <tr key={r.name} className="border-b border-[#f5ecea]"><td className="py-2 pr-3 text-[#2a1f1f]">{r.name}</td><td className="py-2 pr-3 text-emerald-700">{formatRupiah(r.income) || '-'}</td><td className="py-2 pr-3 text-[#8f2436]">{formatRupiah(r.expense) || '-'}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-6">
          <h3 className="text-base font-semibold text-[#2a1f1f]">Rincian Transaksi</h3>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-[#efe3e1] text-left text-[#7a6a6a]"><th className="py-2 pr-3">Tanggal</th><th className="py-2 pr-3">Tipe</th><th className="py-2 pr-3">Kategori</th><th className="py-2 pr-3">Sumber Dana</th><th className="py-2 pr-3">Nominal</th><th className="py-2">Catatan</th></tr></thead>
              <tbody>
                {filtered.length === 0 ? <tr><td className="py-3 text-[#7a6a6a]" colSpan={6}>Tidak ada transaksi pada periode ini.</td></tr> : filtered.map((t)=> (
                  <tr key={t.id} className="border-b border-[#f5ecea]">
                    <td className="py-2 pr-3 whitespace-nowrap text-[#5a4a4a]">{formatDateTime(t.transaction_at)}</td>
                    <td className="py-2 pr-3">{t.type==='income'?'Pemasukan':'Pengeluaran'}</td>
                    <td className="py-2 pr-3">{t.categories?.name ?? '-'}</td>
                    <td className="py-2 pr-3">{t.accounts?.name ?? '-'}</td>
                    <td className={`py-2 pr-3 font-medium ${t.type==='income'?'text-emerald-700':'text-[#8f2436]'}`}>{t.type==='income'?'+':'-'}{formatRupiah(Number(t.amount))}</td>
                    <td className="py-2 text-[#6a5a5a]">{t.note ?? ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
