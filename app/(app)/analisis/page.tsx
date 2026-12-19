import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import {
  getAccountsWithBalance,
  getExpenseDistribution,
  getFinancialSettings,
  getMonthlyCashFlow,
  getReferenceIncome,
} from "@/lib/queries";
import { calculateHealthScore } from "@/lib/health-score";
import {
  formatRupiah,
  getCurrentYearMonth,
  getJakartaMonthRange,
  getJakartaYearRange,
} from "@/lib/format";
import { CashFlowChart } from "@/components/CashFlowChart";
import { ExpensePie } from "@/components/ExpensePie";
import { HealthScoreCard } from "@/components/HealthScoreCard";
import { AnalysisControls } from "@/components/AnalysisControls";

const STAGE_LABELS: Record<string, string> = {
  emergency: "Menjaga Dana Darurat",
  savings: "Menabung",
  investment: "Investasi",
};

interface PageProps {
  searchParams: Promise<{
    year?: string;
    period?: string;
    start?: string;
    end?: string;
  }>;
}

export default async function AnalisisPage({ searchParams }: PageProps) {
  const user = await getCurrentUser();

  if (!user) redirect("/login");

  const query = await searchParams;
  const { year: currentYear } = getCurrentYearMonth();
  const year = Number(query.year) || currentYear;
  const period = ["month", "3m", "year", "custom"].includes(query.period ?? "")
    ? (query.period as string)
    : "month";

  const settings = await getFinancialSettings(user.id);
  const accounts = await getAccountsWithBalance(user.id);
  const sumAllocation = (allocation: string) =>
    accounts
      .filter((a) => a.is_active && a.allocation === allocation)
      .reduce((sum, a) => sum + (Number(a.balance) || 0), 0);
  const emergencyBalance = sumAllocation("emergency");
  const savingsBalance = sumAllocation("savings");
  const investmentBalance = sumAllocation("investment");

  const referenceIncome = await getReferenceIncome(
    user.id,
    settings.income_basis_months,
  );
  const health = calculateHealthScore({
    emergencyBalance,
    savingsBalance,
    investmentBalance,
    referenceIncome,
    emergencyMinMonths: settings.emergency_min_months,
    emergencyMaxMonths: settings.emergency_max_months,
    savingsMultiplier: settings.savings_multiplier,
  });

  const cashFlow = await getMonthlyCashFlow(user.id, year);

  let range = getJakartaMonthRange(0, 1);
  if (period === "3m") range = getJakartaMonthRange(0, 3);
  if (period === "year") range = getJakartaYearRange(year);
  if (period === "custom" && query.start && query.end) {
    const start = new Date(query.start);
    const end = new Date(query.end);
    if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime())) {
      range = { start, end };
    }
  }
  const distribution = await getExpenseDistribution(
    user.id,
    range.start.toISOString(),
    range.end.toISOString(),
  );

  let suggestion =
    "Belum ada data pemasukan untuk menilai kondisi keuangan Anda.";
  if (referenceIncome > 0) {
    if (health.emergencyRatio < 1) {
      const needed = (health.minMonths - health.emergencyMonthsCovered) * referenceIncome;
      suggestion = `Dana darurat baru ${health.emergencyMonthsCovered.toFixed(1)} bulan penghasilan. Tambah ${formatRupiah(
        Math.ceil(needed),
      )} untuk mencapai ${health.minMonths} bulan.`;
    } else if (health.savingsRatio < 1) {
      suggestion = `Dana darurat memenuhi target. Target tabungan adalah ${health.multiplier}× penghasilan (${formatRupiah(
        health.savingsTarget,
      )}) — belum tercapai.`;
    } else if (health.investmentScore === 0) {
      suggestion = "Tahap tabungan selesai. Mulai pertimbangkan dana investasi.";
    } else {
      suggestion = "Kondisi keuangan Anda sehat. Pertahankan pola pengeluaran.";
    }
  }

  const years = Array.from({ length: 7 }, (_, i) => currentYear - 5 + i);

  return (
    <div className="mx-auto w-full max-w-5xl p-4 pb-24 md:p-8">
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-zinc-900">Analisis &amp; Grafik</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Skor kesehatan keuangan, arus kas, dan distribusi pengeluaran.
        </p>
      </header>

      <Suspense fallback={<div className="h-24 rounded-xl bg-zinc-100" />}>
        <AnalysisControls
          years={years}
          currentYear={currentYear}
          period={period}
          year={year}
          start={query.start}
          end={query.end}
        />
      </Suspense>

      {referenceIncome > 0 ? (
        <div className="mt-6">
          <HealthScoreCard
            score={health.score}
            label={health.label}
            stage={STAGE_LABELS[health.stage] ?? health.stage}
            emergencyProgress={health.emergencyRatio}
            emergencyIdealProgress={health.emergencyIdealProgress}
            savingsProgress={health.savingsRatio}
            investmentProgress={
              investmentBalance > 0
                ? Math.min(1, investmentBalance / Math.max(1, health.savingsTarget))
                : 0
            }
            suggestion={suggestion}
            emergencyGap={health.emergencyGap}
            savingsGap={health.savingsGap}
            emergencyTarget={health.emergencyTarget}
            savingsTarget={health.savingsTarget}
            minMonths={health.minMonths}
            maxMonths={health.maxMonths}
            multiplier={health.multiplier}
          />
        </div>
      ) : (
        <div className="mt-6 rounded-xl border border-dashed border-zinc-300 bg-white p-8 text-center">
          <h2 className="text-lg font-semibold text-zinc-900">
            Belum cukup data untuk menghitung skor
          </h2>
          <p className="mt-2 text-sm text-zinc-500">
            Catat pemasukan terlebih dahulu agar dana darurat, tabungan, dan
            investasi bisa dinilai.
          </p>
        </div>
      )}

      <div className="mt-6 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
        <h2 className="text-lg font-semibold text-zinc-900">
          Arus Kas {year}
        </h2>
        <div className="mt-4">
          <CashFlowChart data={cashFlow} year={year} />
        </div>
      </div>

      <div className="mt-6 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
        <h2 className="text-lg font-semibold text-zinc-900">
          Distribusi Pengeluaran
        </h2>
        {distribution.length > 0 ? (
          <ExpensePie data={distribution} />
        ) : (
          <p className="py-10 text-center text-sm text-zinc-500">
            Belum ada pengeluaran pada periode ini.
          </p>
        )}
      </div>
    </div>
  );
}
