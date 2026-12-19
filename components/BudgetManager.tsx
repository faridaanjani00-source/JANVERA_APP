"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { upsertBudget, deleteBudget } from "@/lib/actions/budgets";
import { formatRupiah } from "@/lib/format";
import { MoneyInput } from "@/components/MoneyInput";
import type { Category } from "@/lib/queries";
import type { BudgetRow } from "@/lib/janvera";

type BudgetView = BudgetRow & { category_name: string; spent: number };

export function BudgetManager({
  month,
  categories,
  budgets,
  spentByCategory,
}: {
  month: string;
  categories: Category[];
  budgets: BudgetRow[];
  spentByCategory: Record<string, number>;
}) {
  const router = useRouter();
  const expenseCats = categories.filter((c) => c.type === "expense");
  const [categoryId, setCategoryId] = useState(expenseCats[0]?.id ?? "");
  const [amount, setAmount] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const rows: BudgetView[] = useMemo(() => {
    return budgets.map((b) => ({
      ...b,
      category_name: expenseCats.find((c) => c.id === b.category_id)?.name ?? "Kategori",
      spent: spentByCategory[b.category_id] ?? 0,
    })).sort((a,b)=>b.amount-a.amount);
  }, [budgets, expenseCats, spentByCategory]);

  const totalBudget = rows.reduce((s, r) => s + r.amount, 0);
  const totalSpent = rows.reduce((s, r) => s + r.spent, 0);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true); setError(null);
    const res = await upsertBudget({ category_id: categoryId, amount: Number(amount || 0), month });
    setSaving(false);
    if (!res.ok) { setError(res.error); return; }
    setAmount("");
    router.refresh();
  }

  async function remove(id: string) {
    if (!confirm("Hapus anggaran kategori ini?")) return;
    const res = await deleteBudget(id);
    if (!res.ok) setError(res.error);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="janvera-card p-4"><p className="text-xs font-medium uppercase tracking-wide text-[#7a6a6a]">Total Anggaran</p><p className="mt-2 text-xl font-bold text-[#2a1f1f]">{formatRupiah(totalBudget) || "Rp 0,-"}</p></div>
        <div className="janvera-card p-4"><p className="text-xs font-medium uppercase tracking-wide text-[#7a6a6a]">Terpakai</p><p className="mt-2 text-xl font-bold text-[#8f2436]">{formatRupiah(totalSpent) || "Rp 0,-"}</p></div>
        <div className="janvera-card p-4"><p className="text-xs font-medium uppercase tracking-wide text-[#7a6a6a]">Sisa Anggaran</p><p className="mt-2 text-xl font-bold text-[#4f7a57]">{formatRupiah(Math.max(0, totalBudget-totalSpent)) || "Rp 0,-"}</p></div>
      </div>

      <form onSubmit={save} className="janvera-card p-5 space-y-4">
        <h2 className="text-base font-semibold text-[#2a1f1f]">Atur Anggaran Kategori</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="janvera-label">Kategori pengeluaran</label>
            <select value={categoryId} onChange={(e)=>setCategoryId(e.target.value)} className="janvera-input">
              {expenseCats.map((c)=><option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="janvera-label">Batas anggaran (per bulan)</label>
            <MoneyInput value={amount} onChange={setAmount} />
          </div>
        </div>
        {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <button type="submit" disabled={saving} className="janvera-btn-primary">{saving?"Menyimpan...":"Simpan Anggaran"}</button>
      </form>

      <div className="janvera-card p-5">
        <h2 className="text-base font-semibold text-[#2a1f1f]">Anggaran Bulan Ini</h2>
        <p className="mt-1 text-sm text-[#7a6a6a]">Progress berdasarkan transaksi pengeluaran yang tercatat.</p>
        <div className="mt-4 space-y-4">
          {rows.length === 0 ? <p className="text-sm text-[#7a6a6a]">Belum ada anggaran. Tambahkan batas per kategori di atas.</p> : rows.map((r) => {
            const pct = r.amount > 0 ? (r.spent / r.amount) * 100 : 0;
            const capped = Math.min(100, pct);
            const over = r.spent > r.amount;
            const warn = !over && pct >= 80;
            return (
              <div key={r.id} className="rounded-xl border border-[#efe3e1] p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-[#2a1f1f]">{r.category_name}</p>
                    <p className="text-xs text-[#7a6a6a]">{formatRupiah(r.spent) || "Rp 0,-"} dari {formatRupiah(r.amount)}</p>
                  </div>
                  <div className="text-right">
                    <p className={`text-sm font-semibold ${over ? "text-red-600" : warn ? "text-amber-600" : "text-[#4f7a57]"}`}>
                      {over ? "Melebihi batas" : `Sisa ${formatRupiah(Math.max(0, r.amount-r.spent)) || "Rp 0,-"}`}
                    </p>
                    <button type="button" onClick={()=>remove(r.id)} className="mt-1 text-xs text-[#8f2436] underline">Hapus</button>
                  </div>
                </div>
                <div className="mt-3 h-2.5 w-full rounded-full bg-[#f3eaea]">
                  <div className={`h-2.5 rounded-full ${over ? "bg-red-500" : warn ? "bg-amber-500" : "bg-[#8f2436]"}`} style={{ width: `${capped}%` }} />
                </div>
                <p className="mt-1 text-[11px] text-[#7a6a6a]">{Math.round(pct)}% terpakai {over ? "— kurangi pengeluaran kategori ini." : warn ? "— mendekati batas anggaran." : ""}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
