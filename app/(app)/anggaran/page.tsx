import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getCategories, getTransactions } from "@/lib/queries";
import { getBudgets } from "@/lib/queries-janvera";
import { monthStartIso } from "@/lib/janvera";
import { BudgetManager } from "@/components/BudgetManager";
import { getJakartaMonthRange } from "@/lib/format";

export default async function AnggaranPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const month = monthStartIso();
  const range = getJakartaMonthRange(0, 1);
  const [categories, budgets, transactions] = await Promise.all([
    getCategories(user.id),
    getBudgets(user.id, month),
    getTransactions(user.id, { type: "expense", start: range.start.toISOString(), end: range.end.toISOString(), limit: 1000 }),
  ]);
  const spentByCategory: Record<string, number> = {};
  for (const t of transactions) spentByCategory[t.category_id] = (spentByCategory[t.category_id] ?? 0) + (Number(t.amount) || 0);

  return (
    <div className="mx-auto w-full max-w-4xl p-4 md:p-8">
      <header className="mb-6">
        <p className="text-xs font-semibold tracking-[0.2em] text-[#8f2436]">JANVÉRA</p>
        <h1 className="mt-1 text-2xl font-bold text-[#2a1f1f]">Anggaran Bulanan</h1>
        <p className="mt-1 text-sm text-[#7a6a6a]">Tetapkan batas pengeluaran per kategori dan pantau pemakaiannya secara real-time.</p>
      </header>
      <BudgetManager month={month} categories={categories} budgets={budgets} spentByCategory={spentByCategory} />
    </div>
  );
}
