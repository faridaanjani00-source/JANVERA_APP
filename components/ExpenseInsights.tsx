"use client";

import Link from "next/link";
import { useMemo } from "react";
import { formatRupiah, getJakartaNowParts, toJakartaDateTimeLocal } from "@/lib/format";
import type { BudgetRow } from "@/lib/janvera";
import type { Category, TransactionWithRelations } from "@/lib/queries";

type ExpenseInsightsProps = {
  transactions: TransactionWithRelations[];
  categories: Category[];
  budgets: BudgetRow[];
};

function monthKey(offset: number): string {
  const { year, month } = getJakartaNowParts();
  const d = new Date(Date.UTC(year, month - 1 + offset, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

function dateKey(t: TransactionWithRelations): string {
  return toJakartaDateTimeLocal(t.transaction_at).slice(0, 10);
}

export function ExpenseInsights({ transactions, categories, budgets }: ExpenseInsightsProps) {
  const stats = useMemo(() => {
    const now = getJakartaNowParts();
    const today = `${now.year}-${String(now.month).padStart(2, "0")}-${String(now.day).padStart(2, "0")}`;
    const weekStart = new Date(`${today}T00:00:00Z`);
    weekStart.setUTCDate(weekStart.getUTCDate() - 6);
    const weekKey = weekStart.toISOString().slice(0, 10);
    const currentMonth = monthKey(0);
    const previousMonth = monthKey(-1);

    const amounts = transactions.map((t) => ({ ...t, key: dateKey(t), value: Number(t.amount) }));
    const sum = (rows: typeof amounts) => rows.reduce((acc, t) => acc + t.value, 0);
    const todayTotal = sum(amounts.filter((t) => t.key === today));
    const weekTotal = sum(amounts.filter((t) => t.key >= weekKey && t.key <= today));
    const monthRows = amounts.filter((t) => t.key.startsWith(currentMonth));
    const monthTotal = sum(monthRows);
    const previousTotal = sum(amounts.filter((t) => t.key.startsWith(previousMonth)));
    const dailyAverage = monthTotal / Math.max(1, now.day);
    const comparison = previousTotal > 0 ? ((monthTotal - previousTotal) / previousTotal) * 100 : null;

    const byCategory = new Map<string, number>();
    for (const t of monthRows) byCategory.set(t.category_id, (byCategory.get(t.category_id) ?? 0) + t.value);
    const categoryTotals = [...byCategory.entries()]
      .map(([id, total]) => ({
        id,
        total,
        name: categories.find((c) => c.id === id)?.name ?? "Lain-lain",
        icon: categories.find((c) => c.id === id)?.icon ?? "✨",
      }))
      .sort((a, b) => b.total - a.total);
    const largest = categoryTotals[0] ?? null;

    const trend = Array.from({ length: 6 }, (_, i) => {
      const key = monthKey(i - 5);
      const label = key.slice(5);
      const total = sum(amounts.filter((t) => t.key.startsWith(key)));
      return { key, label, total };
    });

    const budgetRows = budgets.map((b) => {
      const spent = byCategory.get(b.category_id) ?? 0;
      const category = categories.find((c) => c.id === b.category_id);
      return {
        ...b,
        name: category?.name ?? "Kategori",
        icon: category?.icon ?? "✨",
        spent,
        remaining: Number(b.amount) - spent,
        percent: Math.min(100, Math.round((spent / Number(b.amount)) * 100)),
      };
    });

    return { todayTotal, weekTotal, monthTotal, previousTotal, dailyAverage, comparison, categoryTotals, largest, trend, budgetRows };
  }, [transactions, categories, budgets]);

  const maxCategory = Math.max(1, ...stats.categoryTotals.map((c) => c.total));
  const maxTrend = Math.max(1, ...stats.trend.map((t) => t.total));

  const cards = [
    { label: "Hari ini", value: stats.todayTotal, tone: "text-[#8f2436]" },
    { label: "7 hari terakhir", value: stats.weekTotal, tone: "text-[#6f1d2a]" },
    { label: "Bulan ini", value: stats.monthTotal, tone: "text-[#6f1d2a]" },
    { label: "Rata-rata harian", value: stats.dailyAverage, tone: "text-[#8a6a3a]" },
  ];

  return (
    <div className="space-y-5">
      <section className="janvera-mobile-stat-grid grid gap-3 lg:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="janvera-card p-4">
            <p className="text-xs text-[#8a7a7a]">{card.label}</p>
            <p className={`mt-1 break-words text-lg font-semibold ${card.tone}`} title={formatRupiah(card.value)}>
              {formatRupiah(card.value) || "Rp 0,-"}
            </p>
          </div>
        ))}
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="janvera-card p-5">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#2a1f1f]">Kategori terbesar bulan ini</h3>
            {stats.largest && (
              <span className="text-xs text-[#8a7a7a]">{stats.largest.name}</span>
            )}
          </div>
          <div className="mt-4 flex flex-wrap items-baseline gap-2">
            <span className="truncate text-xl font-semibold text-[#8f2436] sm:text-2xl" title={formatRupiah(stats.largest?.total ?? 0)}>
              {formatRupiah(stats.largest?.total ?? 0) || "Rp 0,-"}
            </span>
            {stats.comparison !== null && (
              <span className={`text-xs font-medium ${stats.comparison > 0 ? "text-red-600" : "text-emerald-600"}`}>
                {stats.comparison > 0 ? "+" : ""}{stats.comparison.toFixed(1)}% vs bulan lalu
              </span>
            )}
          </div>
          <div className="mt-5 space-y-3">
            {stats.categoryTotals.slice(0, 6).map((c) => (
              <div key={c.id}>
                <div className="flex min-w-0 justify-between gap-2 text-xs text-[#5a4a4a]">
                  <span className="min-w-0 truncate">{c.icon} {c.name}</span>
                  <span className="shrink-0 font-medium">{formatRupiah(c.total)}</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#f4e9e7]">
                  <div
                    className="h-full rounded-full bg-[linear-gradient(90deg,#8f2436,#d9887a)]"
                    style={{ width: `${Math.max(3, (c.total / maxCategory) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
            {stats.categoryTotals.length === 0 && (
              <p className="text-sm text-[#8a7a7a]">Belum ada pengeluaran bulan ini.</p>
            )}
          </div>
        </div>

        <div className="janvera-card p-5">
          <h3 className="text-sm font-semibold text-[#2a1f1f]">Tren pengeluaran 6 bulan</h3>
          <div className="mt-5 flex h-40 items-end justify-between gap-2 border-b border-[#eadfdd] px-1">
            {stats.trend.map((t) => (
              <div key={t.key} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <span className="text-[9px] text-[#8a7a7a]">{t.total > 0 ? `${Math.round(t.total / 1_000_000)}jt` : ""}</span>
                <div
                  className="w-full max-w-9 rounded-t-lg bg-[linear-gradient(180deg,#d9887a,#8f2436)]"
                  style={{ height: `${Math.max(3, (t.total / maxTrend) * 100)}%` }}
                  title={`${t.label}: ${formatRupiah(t.total)}`}
                />
                <span className="text-[10px] text-[#8a7a7a]">{t.label}</span>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-[#8a7a7a]">
            Total bulan lalu: {formatRupiah(stats.previousTotal) || "Rp 0,-"}
          </p>
        </div>
      </section>

      <section className="janvera-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#2a1f1f]">Sisa anggaran bulan ini</h3>
            <p className="mt-1 text-xs text-[#8a7a7a]">Dihitung otomatis dari transaksi, tanpa double counting.</p>
          </div>
          <Link href="/anggaran" className="text-xs font-semibold text-[#8f2436] underline">Atur anggaran</Link>
        </div>
        {stats.budgetRows.length === 0 ? (
          <p className="mt-4 rounded-xl bg-[#fdfaf9] p-4 text-sm text-[#7a6a6a]">
            Belum ada anggaran bulan ini.{" "}
            <Link href="/anggaran" className="font-semibold text-[#6f1d2a] underline">Tambahkan sekarang</Link>.
          </p>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {stats.budgetRows.map((b) => (
              <div key={b.id} className="rounded-xl border border-[#eadfdd] p-3">
                <div className="flex min-w-0 items-center justify-between gap-2">
                  <span className="min-w-0 truncate text-sm font-medium text-[#4a3a3a]">{b.icon} {b.name}</span>
                  <span className={`shrink-0 text-xs font-semibold ${b.remaining < 0 ? "text-red-600" : "text-emerald-600"}`}>
                    {formatRupiah(b.remaining)}
                  </span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#f4e9e7]">
                  <div
                    className={`h-full rounded-full ${b.percent >= 100 ? "bg-red-600" : "bg-[#c8a96a]"}`}
                    style={{ width: `${b.percent}%` }}
                  />
                </div>
                <p className="mt-1 text-[11px] text-[#8a7a7a]">
                  Terpakai {formatRupiah(b.spent)} dari {formatRupiah(b.amount)} ({b.percent}%)
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
