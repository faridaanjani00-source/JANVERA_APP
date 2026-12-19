import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getAccountsWithBalance, getCategories, getTransactions } from "@/lib/queries";
import { getBudgets } from "@/lib/queries-janvera";
import { ExpensePageClient } from "@/components/ExpensePageClient";

export default async function PengeluaranPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [accounts, categories, transactions, budgets] = await Promise.all([
    getAccountsWithBalance(user.id),
    getCategories(user.id),
    getTransactions(user.id, { type: "expense", limit: 1000 }),
    getBudgets(user.id),
  ]);

  return (
    <div className="mx-auto w-full max-w-6xl p-4 pb-24 md:p-8">
      <header className="mb-6">
        <p className="text-xs font-semibold tracking-[0.2em] text-[#8f2436]">JANVÉRA · PENGELUARAN</p>
        <h1 className="mt-1 text-2xl font-bold text-[#2a1f1f]">Catat &amp; Kelola Pengeluaran</h1>
        <p className="mt-1 text-sm text-[#7a6a6a]">
          Setiap transaksi langsung memperbarui saldo sumber dana dan sisa anggaran kategori.
        </p>
      </header>

      <ExpensePageClient
        accounts={accounts}
        categories={categories}
        transactions={transactions}
        budgets={budgets}
      />
    </div>
  );
}
