import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { getAccountsWithBalance, getMonthlyCashFlow, getRecentTransactions, getTransactions } from "@/lib/queries";
import { getProfile, getBudgets, getSavingsGoals, getGoalEntries, getBills, billStatus } from "@/lib/queries-janvera";
import { formatRupiah, getCurrentYearMonth, getJakartaMonthRange } from "@/lib/format";
import { monthStartIso } from "@/lib/janvera";
import { TransactionList } from "@/components/TransactionList";
import { CashFlowChart } from "@/components/CashFlowChart";
import { processDueRecurring } from "@/lib/actions/recurring";

export default async function RingkasanPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  await processDueRecurring();

  const { year, month } = getCurrentYearMonth();
  const monthIso = monthStartIso();
  const range = getJakartaMonthRange(0, 1);

  const [accounts, cashFlow, recentTransactions, profile, budgets, goals, goalEntries, bills, monthExpenses] = await Promise.all([
    getAccountsWithBalance(user.id),
    getMonthlyCashFlow(user.id, year),
    getRecentTransactions(user.id, 8),
    getProfile(user.id, user.email),
    getBudgets(user.id, monthIso),
    getSavingsGoals(user.id),
    getGoalEntries(user.id),
    getBills(user.id),
    getTransactions(user.id, { type: "expense", start: range.start.toISOString(), end: range.end.toISOString(), limit: 1000 }),
  ]);

  const active = accounts.filter((a) => a.is_active);
  const totalBalance = active.reduce((sum, a) => sum + (Number(a.balance) || 0), 0);
  const emergencyBalance = active.filter((a) => a.allocation === "emergency").reduce((sum, a) => sum + (Number(a.balance) || 0), 0);
  const savingsBalance = active.filter((a) => a.allocation === "savings").reduce((sum, a) => sum + (Number(a.balance) || 0), 0);

  const currentMonth = cashFlow.find((r) => r.month === month) ?? { month, income: 0, expense: 0 };
  const incomeThisMonth = Number(currentMonth.income) || 0;
  const expenseThisMonth = Number(currentMonth.expense) || 0;
  const netThisMonth = incomeThisMonth - expenseThisMonth;

  const spentByCategory: Record<string, number> = {};
  for (const t of monthExpenses) spentByCategory[t.category_id] = (spentByCategory[t.category_id] ?? 0) + (Number(t.amount) || 0);
  const totalBudget = budgets.reduce((s,b)=>s+Number(b.amount),0);
  const totalBudgetSpent = budgets.reduce((s,b)=>s+(spentByCategory[b.category_id] ?? 0),0);

  const goalProgress = goals.slice(0,2).map((g) => {
    const bal = goalEntries.filter((e)=>e.goal_id===g.id).reduce((s,e)=>s + (e.entry_type==='deposit'?e.amount:-e.amount),0);
    return { ...g, bal, pct: g.target_amount>0 ? Math.min(100, (bal/g.target_amount)*100) : 0 };
  });

  const dueBills = bills.filter((b) => {
    const st = billStatus(b);
    return st === 'due_soon' || st === 'overdue';
  }).slice(0, 4);

  const today = new Date().toLocaleDateString('id-ID', { weekday:'long', day:'numeric', month:'long', year:'numeric', timeZone:'Asia/Jakarta' });

  return (
    <div className="mx-auto w-full max-w-6xl p-4 pb-24 md:p-8">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-[#8f2436]">JANVÉRA</p>
          <h1 className="mt-1 text-2xl font-bold text-[#2a1f1f]">Halo, {profile.full_name || 'Pengguna JANVÉRA'} 👋</h1>
          <p className="mt-1 text-sm text-[#7a6a6a]">{today} • Keuangan Terarah, Hidup Lebih Bermakna.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/transaksi" className="janvera-btn-secondary">+ Pengeluaran</Link>
          <Link href="/pemasukan" className="janvera-btn-primary">+ Pemasukan</Link>
        </div>
      </header>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="janvera-card p-4"><p className="text-xs font-medium uppercase tracking-wide text-[#7a6a6a]">Total Saldo</p><p className="mt-2 text-xl font-bold text-[#2a1f1f]">{formatRupiah(totalBalance) || 'Rp 0,-'}</p></div>
        <div className="janvera-card p-4"><p className="text-xs font-medium uppercase tracking-wide text-[#7a6a6a]">Pemasukan Bulan Ini</p><p className="mt-2 text-xl font-bold text-emerald-700">{formatRupiah(incomeThisMonth) || 'Rp 0,-'}</p></div>
        <div className="janvera-card p-4"><p className="text-xs font-medium uppercase tracking-wide text-[#7a6a6a]">Pengeluaran Bulan Ini</p><p className="mt-2 text-xl font-bold text-[#8f2436]">{formatRupiah(expenseThisMonth) || 'Rp 0,-'}</p></div>
        <div className="janvera-card p-4"><p className="text-xs font-medium uppercase tracking-wide text-[#7a6a6a]">Sisa Uang (Bulan Ini)</p><p className={`mt-2 text-xl font-bold ${netThisMonth>=0?'text-[#2a1f1f]':'text-red-600'}`}>{formatRupiah(netThisMonth) || 'Rp 0,-'}</p></div>
      </section>

      <section className="mt-6 grid gap-4 lg:grid-cols-3">
        <div className="janvera-card p-5 lg:col-span-2">
          <div className="flex items-center justify-between"><h2 className="text-base font-semibold text-[#2a1f1f]">Arus Kas {year}</h2><Link href="/analisis" className="text-sm font-medium text-[#8f2436]">Lihat analisis</Link></div>
          <div className="mt-4"><CashFlowChart data={cashFlow} year={year} /></div>
        </div>

        <div className="space-y-4">
          <div className="janvera-card p-5">
            <h2 className="text-base font-semibold text-[#2a1f1f]">Posisi Dana</h2>
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-[#7a6a6a]">Dana Darurat</span><span className="font-semibold text-[#2a1f1f]">{formatRupiah(emergencyBalance) || 'Rp 0,-'}</span></div>
              <div className="flex justify-between"><span className="text-[#7a6a6a]">Dana Tabungan</span><span className="font-semibold text-[#2a1f1f]">{formatRupiah(savingsBalance) || 'Rp 0,-'}</span></div>
            </div>
          </div>
          <div className="janvera-card p-5">
            <div className="flex items-center justify-between"><h2 className="text-base font-semibold text-[#2a1f1f]">Anggaran Bulan Ini</h2><Link href="/anggaran" className="text-sm text-[#8f2436]">Kelola</Link></div>
            {totalBudget > 0 ? (
              <div className="mt-3">
                <div className="mb-1 flex justify-between text-sm"><span className="text-[#7a6a6a]">Terpakai</span><span className="font-medium text-[#2a1f1f]">{formatRupiah(totalBudgetSpent)} / {formatRupiah(totalBudget)}</span></div>
                <div className="h-2.5 rounded-full bg-[#f3eaea]"><div className="h-2.5 rounded-full bg-[#8f2436]" style={{width:`${Math.min(100,(totalBudgetSpent/totalBudget)*100)}%`}} /></div>
              </div>
            ) : <p className="mt-3 text-sm text-[#7a6a6a]">Belum ada anggaran. <Link href="/anggaran" className="text-[#8f2436] underline">Atur sekarang</Link>.</p>}
          </div>
        </div>
      </section>

      <section className="mt-6 grid gap-4 lg:grid-cols-2">
        <div className="janvera-card p-5">
          <div className="flex items-center justify-between"><h2 className="text-base font-semibold text-[#2a1f1f]">Target Tabungan</h2><Link href="/tabungan" className="text-sm text-[#8f2436]">Lihat semua</Link></div>
          <div className="mt-3 space-y-3">
            {goalProgress.length === 0 ? <p className="text-sm text-[#7a6a6a]">Belum ada target. <Link href="/tabungan" className="text-[#8f2436] underline">Buat target</Link>.</p> : goalProgress.map((g)=> (
              <div key={g.id}>
                <div className="mb-1 flex justify-between text-sm"><span className="font-medium text-[#4a3a3a]">{g.name}</span><span className="text-[#7a6a6a]">{Math.round(g.pct)}%</span></div>
                <div className="h-2 rounded-full bg-[#f3eaea]"><div className="h-2 rounded-full bg-[#c8a96a]" style={{width:`${g.pct}%`}} /></div>
              </div>
            ))}
          </div>
        </div>
        <div className="janvera-card p-5">
          <div className="flex items-center justify-between"><h2 className="text-base font-semibold text-[#2a1f1f]">Tagihan Mendatang</h2><Link href="/tagihan" className="text-sm text-[#8f2436]">Kelola</Link></div>
          <div className="mt-3 space-y-2">
            {dueBills.length === 0 ? <p className="text-sm text-[#7a6a6a]">Tidak ada tagihan yang mendesak.</p> : dueBills.map((b)=> {
              const st = billStatus(b);
              return (
                <div key={b.id} className="flex items-center justify-between rounded-xl bg-[#fbf7f6] px-3 py-2 text-sm">
                  <div><p className="font-medium text-[#2a1f1f]">{b.name}</p><p className="text-xs text-[#7a6a6a]">{b.due_date.split('-').reverse().join('/')}</p></div>
                  <div className="text-right"><p className="font-semibold text-[#8f2436]">{formatRupiah(b.amount)}</p><p className={`text-[11px] ${st==='overdue'?'text-red-600':'text-amber-600'}`}>{st==='overdue'?'Terlambat':'Segera jatuh tempo'}</p></div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="mt-8">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[#2a1f1f]">Transaksi Terakhir</h2>
          <Link href="/transaksi" className="text-sm font-medium text-[#8f2436]">Lihat semua</Link>
        </div>
        <div className="mt-3">
          <TransactionList transactions={recentTransactions} />
        </div>
      </section>
    </div>
  );
}
