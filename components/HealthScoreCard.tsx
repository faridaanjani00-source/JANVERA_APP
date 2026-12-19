import { formatRupiah } from "@/lib/format";

interface HealthScoreCardProps {
  score: number;
  label: string;
  stage: string;
  emergencyProgress: number;
  emergencyIdealProgress?: number;
  savingsProgress: number;
  investmentProgress?: number;
  suggestion: string;
  emergencyGap?: number;
  savingsGap?: number;
  emergencyTarget?: number;
  savingsTarget?: number;
  minMonths?: number;
  maxMonths?: number;
  multiplier?: number;
}

function ProgressBar({
  label,
  value,
  color,
  caption,
}: {
  label: string;
  value: number;
  color: string;
  caption: string;
}) {
  const pct = Math.min(Math.max(value, 0), 1) * 100;
  return (
    <div>
      <div className="mb-1 flex flex-wrap justify-between gap-1 text-sm">
        <span className="font-medium text-[#4a3a3a]">{label}</span>
        <span className="text-[#7a6a6a]">{caption}</span>
      </div>
      <div className="h-2 w-full rounded-full bg-[#f6eeee]">
        <div
          className={`h-2 rounded-full ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function HealthScoreCard({
  score,
  label,
  stage,
  emergencyProgress,
  emergencyIdealProgress = 0,
  savingsProgress,
  investmentProgress = 0,
  suggestion,
  emergencyGap = 0,
  savingsGap = 0,
  emergencyTarget = 0,
  savingsTarget = 0,
  minMonths = 3,
  maxMonths = 6,
  multiplier = 24,
}: HealthScoreCardProps) {
  return (
    <div className="rounded-xl border border-[#eadfdd] bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-[#2a1f1f]">
        Financial Health Score
      </h2>

      <div className="mt-4 flex items-center gap-4 sm:gap-6">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[#f6eeee] sm:h-24 sm:w-24">
          <span className="text-3xl font-bold text-[#2a1f1f]">{score}</span>
        </div>
        <div>
          <p className="text-xl font-bold text-[#2a1f1f] sm:text-2xl">{label}</p>
          <p className="text-sm text-[#7a6a6a]">Tahap saat ini: {stage}</p>
          <p className="mt-1 text-xs text-[#8a7a7a]">Skor 0â€“100</p>
        </div>
      </div>

      <div className="mt-6 space-y-4">
        <ProgressBar
          label={`Dana darurat (${minMonths}Ã— penghasilan)`}
          value={emergencyProgress}
          color="bg-emerald-500"
          caption={`${Math.round(emergencyProgress * 100)}%${emergencyTarget ? ` Â· target ${formatRupiah(emergencyTarget)}` : ""}`}
        />
        <ProgressBar
          label={`Dana darurat ideal (${maxMonths}Ã— penghasilan)`}
          value={emergencyIdealProgress}
          color="bg-teal-500"
          caption={`${Math.round(emergencyIdealProgress * 100)}%`}
        />
        <ProgressBar
          label={`Tabungan (${multiplier}Ã— penghasilan)`}
          value={savingsProgress}
          color="bg-blue-500"
          caption={`${Math.round(savingsProgress * 100)}%${savingsTarget ? ` Â· target ${formatRupiah(savingsTarget)}` : ""}`}
        />
        <ProgressBar
          label="Investasi"
          value={investmentProgress}
          color="bg-purple-500"
          caption={investmentProgress > 0 ? "Dana investasi tersedia" : "Belum ada dana investasi"}
        />
      </div>

      <div className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
        <p className="rounded-xl bg-[#fbf7f6] p-3 text-[#4a3a3a]">
          Kekurangan dana darurat:{" "}
          <span className="font-semibold">{formatRupiah(emergencyGap)}</span>
        </p>
        <p className="rounded-xl bg-[#fbf7f6] p-3 text-[#4a3a3a]">
          Kekurangan tabungan:{" "}
          <span className="font-semibold">{formatRupiah(savingsGap)}</span>
        </p>
      </div>

      <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">
        {suggestion}
      </p>
    </div>
  );
}

