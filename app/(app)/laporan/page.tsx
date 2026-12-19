import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getTransactions } from "@/lib/queries";
import { ReportView } from "@/components/ReportView";
import { getJakartaMonthRange } from "@/lib/format";

export default async function LaporanPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const transactions = await getTransactions(user.id, { limit: 1000 });
  const range = getJakartaMonthRange(0, 1);
  const start = range.start.toISOString().slice(0,10);
  // end is exclusive; show last day of month
  const endDate = new Date(range.end.getTime() - 86400000);
  const end = endDate.toISOString().slice(0,10);
  return (
    <div className="mx-auto w-full max-w-6xl p-4 md:p-8">
      <header className="mb-6">
        <p className="text-xs font-semibold tracking-[0.2em] text-[#8f2436]">JANVÉRA</p>
        <h1 className="mt-1 text-2xl font-bold text-[#2a1f1f]">Laporan Keuangan</h1>
        <p className="mt-1 text-sm text-[#7a6a6a]">Filter, tinjau, dan unduh laporan keuangan Anda.</p>
      </header>
      <ReportView transactions={transactions} defaultStart={start} defaultEnd={end} />
    </div>
  );
}
