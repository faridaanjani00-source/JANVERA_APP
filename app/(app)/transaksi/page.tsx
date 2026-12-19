import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getAccountsWithBalance, getCategories, getTransactions } from "@/lib/queries";
import { processDueRecurring } from "@/lib/actions/recurring";
import { TransactionPageClient } from "@/components/TransactionPageClient";
import { RecurringManager } from "@/components/RecurringManager";
import { ExpenseInsights } from "@/components/ExpenseInsights";
import { getBudgets, getRecurring } from "@/lib/queries-janvera";

export default async function TransaksiPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  await processDueRecurring();

  const [accounts, categories, transactions, recurring, budgets] = await Promise.all([
    getAccountsWithBalance(user.id),
    getCategories(user.id),
    getTransactions(user.id, { type: "expense", limit: 1000 }),
    getRecurring(user.id),
    getBudgets(user.id),
  ]);

  return (
    <div className="mx-auto w-full max-w-6xl p-4 pb-24 md:p-8">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-[#8f2436]">JANVÉRA</p>
          <h1 className="mt-1 text-2xl font-bold text-[#2a1f1f]">Transaksi</h1>
          <p className="mt-1 text-sm text-[#7a6a6a]">
            Catat dan kelola pengeluaran harian Anda, termasuk transaksi berulang.
          </p>
        </div>
        <Link href="/pengeluaran" className="janvera-btn-secondary !px-3 !py-2 !text-xs">
          Buka halaman Pengeluaran →
        </Link>
      </header>

      <ExpenseInsights transactions={transactions} categories={categories} budgets={budgets} />

      <div className="mt-6">
        <TransactionPageClient
          type="expense"
          accounts={accounts}
          categories={categories}
          transactions={transactions}
        />
      </div>

      <section id="transaksi-berulang" className="mt-10 scroll-mt-24">
        <RecurringManager type="expense" accounts={accounts} categories={categories} items={recurring} />
      </section>
    </div>
  );
}
