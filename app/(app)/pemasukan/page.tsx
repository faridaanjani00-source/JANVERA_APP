import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getAccountsWithBalance, getCategories, getTransactions } from "@/lib/queries";
import { getRecurring } from "@/lib/queries-janvera";
import { processDueRecurring } from "@/lib/actions/recurring";
import { TransactionPageClient } from "@/components/TransactionPageClient";
import { RecurringManager } from "@/components/RecurringManager";

export default async function PemasukanPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  await processDueRecurring();

  const [accounts, categories, transactions, recurring] = await Promise.all([
    getAccountsWithBalance(user.id),
    getCategories(user.id),
    getTransactions(user.id, { type: "income", limit: 500 }),
    getRecurring(user.id),
  ]);

  return (
    <div className="mx-auto w-full max-w-3xl p-4 pb-24 md:p-8">
      <header className="mb-6">
        <p className="text-xs font-semibold tracking-[0.2em] text-[#8f2436]">JANVÉRA</p>
        <h1 className="mt-1 text-2xl font-bold text-[#2a1f1f]">Pemasukan</h1>
        <p className="mt-1 text-sm text-[#7a6a6a]">Catat pemasukan dari gaji, bonus, dan sumber lainnya.</p>
      </header>

      <TransactionPageClient type="income" accounts={accounts} categories={categories} transactions={transactions} />
      <RecurringManager type="income" accounts={accounts} categories={categories} items={recurring} />
    </div>
  );
}
