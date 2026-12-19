"use client";

import { useMemo, useState } from "react";
import { deleteTransactionById } from "@/lib/actions/transactions";
import { formatDateTime, formatRupiah, toJakartaDateTimeLocal } from "@/lib/format";
import type {
  AccountBalance,
  Category,
  TransactionType,
  TransactionWithRelations,
} from "@/lib/queries";

interface TransactionListProps {
  transactions: TransactionWithRelations[];
  accounts?: AccountBalance[];
  categories?: Category[];
  type?: TransactionType;
  onEdit?: (transaction: TransactionWithRelations) => void;
}

export function TransactionList({
  transactions,
  accounts = [],
  categories = [],
  type,
  onEdit,
}: TransactionListProps) {
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [accountId, setAccountId] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<"desc" | "asc">("desc");
  const [error, setError] = useState<string | null>(null);

  const categoryOptions = categories.filter((c) => !type || c.type === type);
  const categoryName = useMemo(() => {
    const map = new Map(categories.map((c) => [c.id, c]));
    return (t: TransactionWithRelations) => map.get(t.category_id);
  }, [categories]);

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const rows = transactions.filter((t) => {
      const localDate = toJakartaDateTimeLocal(t.transaction_at).slice(0, 10);
      if (start && localDate < start) return false;
      if (end && localDate > end) return false;
      if (categoryId && t.category_id !== categoryId) return false;
      if (accountId && t.account_id !== accountId) return false;
      if (needle) {
        const haystack = [
          t.title ?? "",
          t.note ?? "",
          t.categories?.name ?? "",
          t.payment_method ?? "",
        ].join(" ").toLowerCase();
        if (!haystack.includes(needle)) return false;
      }
      return true;
    });
    return [...rows].sort((a, b) => {
      const diff = new Date(a.transaction_at).getTime() - new Date(b.transaction_at).getTime();
      return sort === "asc" ? diff : -diff;
    });
  }, [transactions, start, end, categoryId, accountId, search, sort]);

  async function handleDelete(t: TransactionWithRelations) {
    const label = t.title || t.categories?.name || "transaksi ini";
    if (!window.confirm(`Hapus "${label}"? Saldo dan anggaran akan dihitung ulang. Tindakan ini tidak dapat dibatalkan.`)) return;
    setError(null);
    const result = await deleteTransactionById(t.id);
    if (!result.ok) setError(result.error);
  }

  return (
    <div className="space-y-3">
      {(accounts.length > 0 || categories.length > 0) && (
        <div className="grid grid-cols-1 gap-2 rounded-xl border border-[#eadfdd] bg-white p-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="text-xs text-[#6a5a5a]">
            Dari tanggal
            <input type="date" value={start} onChange={(e) => setStart(e.target.value)} className="janvera-input !mt-1 !py-1.5 !text-sm" />
          </label>
          <label className="text-xs text-[#6a5a5a]">
            Sampai tanggal
            <input type="date" value={end} onChange={(e) => setEnd(e.target.value)} className="janvera-input !mt-1 !py-1.5 !text-sm" />
          </label>
          <label className="text-xs text-[#6a5a5a]">
            Kategori
            <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="janvera-input !mt-1 !py-1.5 !text-sm">
              <option value="">Semua kategori</option>
              {categoryOptions.map((c) => (
                <option key={c.id} value={c.id}>{c.icon ? `${c.icon} ` : ""}{c.name}</option>
              ))}
            </select>
          </label>
          <label className="text-xs text-[#6a5a5a]">
            Sumber dana
            <select value={accountId} onChange={(e) => setAccountId(e.target.value)} className="janvera-input !mt-1 !py-1.5 !text-sm">
              <option value="">Semua sumber dana</option>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </label>
          <label className="text-xs text-[#6a5a5a]">
            Cari transaksi
            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Nama, catatan, metode..." className="janvera-input !mt-1 !py-1.5 !text-sm" />
          </label>
          <label className="text-xs text-[#6a5a5a]">
            Urutkan
            <select value={sort} onChange={(e) => setSort(e.target.value as "desc" | "asc")} className="janvera-input !mt-1 !py-1.5 !text-sm">
              <option value="desc">Terbaru dulu</option>
              <option value="asc">Terlama dulu</option>
            </select>
          </label>
        </div>
      )}

      <p className="px-1 text-xs text-[#8a7a7a]">
        Menampilkan {visible.length} dari {transactions.length} transaksi · Total{" "}
        <strong className="text-[#6f1d2a]">
          {formatRupiah(visible.reduce((sum, t) => sum + Number(t.amount), 0))}
        </strong>
      </p>

      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {visible.length === 0 ? (
        <p className="rounded-xl border border-[#eadfdd] bg-white p-6 text-center text-sm text-[#7a6a6a]">
          Belum ada transaksi yang cocok.
        </p>
      ) : (
        <ul className="divide-y divide-[#efe3e1] overflow-hidden rounded-xl border border-[#eadfdd] bg-white">
          {visible.map((t) => {
            const category = categoryName(t);
            return (
              <li key={t.id} className="flex min-w-0 flex-col gap-3 p-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#fbf1ef] text-lg">
                    {category?.icon ?? "✨"}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#2a1f1f]">
                      {t.title || category?.name || "Transaksi"}
                    </p>
                    <p className="truncate text-xs text-[#7a6a6a]">
                      {category?.name ?? "Lain-lain"} · {t.accounts?.name ?? "-"} · {formatDateTime(t.transaction_at)}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[#8a7a7a]">
                      {t.payment_method && <span className="rounded-md bg-[#f6f0ef] px-1.5 py-0.5">{t.payment_method}</span>}
                      {t.receipt_url && (
                        <a href={t.receipt_url} target="_blank" rel="noreferrer" className="font-medium text-[#8f2436] underline">
                          Lihat struk
                        </a>
                      )}
                      {t.note && <span className="truncate">“{t.note}”</span>}
                    </div>
                  </div>
                </div>
                <div className="flex min-w-0 items-center justify-between gap-2 sm:shrink-0 sm:flex-col sm:items-end">
                  <span className={`text-sm font-semibold ${t.type === "income" ? "text-green-600" : "text-[#b3263b]"}`}>
                    {t.type === "income" ? "+" : "-"}{formatRupiah(Number(t.amount))}
                  </span>
                  <div className="flex gap-2">
                    {onEdit && (
                      <button type="button" onClick={() => onEdit(t)} className="min-h-9 rounded-lg border border-[#dccfcc] px-3 py-1 text-xs text-[#6a5a5a] hover:bg-[#fbf7f6]">Ubah</button>
                    )}
                    <button type="button" onClick={() => handleDelete(t)} className="min-h-9 rounded-lg border border-[#e6c8c7] px-3 py-1 text-xs text-[#8f2436] hover:bg-[#fff5f4]">Hapus</button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
