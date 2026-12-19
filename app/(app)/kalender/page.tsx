import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getTransactions } from "@/lib/queries";
import { FinanceCalendar } from "@/components/FinanceCalendar";

export default async function KalenderPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  // fetch enough history (last ~400 tx)
  const transactions = await getTransactions(user.id, { limit: 400 });
  return (
    <div className="mx-auto w-full max-w-6xl p-4 md:p-8">
      <header className="mb-6">
        <p className="text-xs font-semibold tracking-[0.2em] text-[#8f2436]">JANVÉRA</p>
        <h1 className="mt-1 text-2xl font-bold text-[#2a1f1f]">Kalender Keuangan</h1>
        <p className="mt-1 text-sm text-[#7a6a6a]">Pantau aktivitas pemasukan dan pengeluaran berdasarkan tanggal.</p>
      </header>
      <FinanceCalendar transactions={transactions} />
    </div>
  );
}
