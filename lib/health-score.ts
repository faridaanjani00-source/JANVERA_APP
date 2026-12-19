export type HealthStage = "emergency" | "savings" | "investment";

export interface HealthScoreInput {
  /** Saldo dana darurat (peruntukan emergency). */
  emergencyBalance: number;
  /** Saldo dana tabungan (peruntukan savings). */
  savingsBalance: number;
  /** Saldo dana investasi (peruntukan investment). */
  investmentBalance: number;
  /** Rata-rata penghasilan bulanan (acuan). */
  referenceIncome: number;
  /** Target minimum dana darurat dalam bulan (default 3). */
  emergencyMinMonths?: number;
  /** Target ideal dana darurat dalam bulan (default 6). */
  emergencyMaxMonths?: number;
  /** Target tabungan sebagai kelipatan penghasilan (default 24). */
  savingsMultiplier?: number;
}

export interface HealthScoreResult {
  score: number;
  stage: HealthStage;
  label: string;
  emergencyScore: number;
  savingsScore: number;
  investmentScore: number;
  /** Dana darurat / (minimum bulan × penghasilan). */
  emergencyRatio: number;
  /** Progres dari target minimum ke target ideal (0–1). */
  emergencyIdealProgress: number;
  /** Tabungan / (multiplier × penghasilan). */
  savingsRatio: number;
  /** Jumlah bulan penghasilan yang tertutup dana darurat. */
  emergencyMonthsCovered: number;
  emergencyTarget: number;
  emergencyIdealTarget: number;
  savingsTarget: number;
  /** Kekurangan nominal untuk mencapai tiap target. */
  emergencyGap: number;
  savingsGap: number;
  minMonths: number;
  maxMonths: number;
  multiplier: number;
}

export function calculateHealthScore(
  input: HealthScoreInput,
): HealthScoreResult {
  const {
    emergencyBalance,
    savingsBalance,
    investmentBalance,
    referenceIncome,
  } = input;
  const minMonths = Math.max(1, input.emergencyMinMonths ?? 3);
  const maxMonths = Math.max(minMonths, input.emergencyMaxMonths ?? 6);
  const multiplier = Math.max(1, input.savingsMultiplier ?? 24);

  const emergencyTarget = referenceIncome * minMonths;
  const emergencyIdealTarget = referenceIncome * maxMonths;
  const savingsTarget = referenceIncome * multiplier;

  const emergencyRatio =
    referenceIncome > 0 ? emergencyBalance / emergencyTarget : 0;
  const emergencyMonthsCovered =
    referenceIncome > 0 ? emergencyBalance / referenceIncome : 0;
  const emergencyIdealProgress =
    referenceIncome > 0 && maxMonths > minMonths
      ? Math.min(
          Math.max(
            (emergencyBalance - emergencyTarget) /
              (emergencyIdealTarget - emergencyTarget),
            0,
          ),
          1,
        )
      : emergencyRatio >= 1
        ? 1
        : 0;

  // Tahap 1 — 30 poin untuk target minimum + 10 poin progres ke target ideal.
  const emergencyScore = Math.min(
    30 * Math.min(emergencyRatio, 1) + 10 * emergencyIdealProgress,
    40,
  );

  const emergencyMet = emergencyBalance >= emergencyTarget;

  // Tahap 2 — 40 poin, baru dihitung jika dana darurat memenuhi target minimum.
  const savingsRatio =
    referenceIncome > 0 ? savingsBalance / savingsTarget : 0;
  const savingsScore = emergencyMet ? 40 * Math.min(savingsRatio, 1) : 0;

  // Tahap 3 — 20 poin jika tabungan tercapai dan saldo investasi > 0.
  const investmentScore =
    emergencyMet && savingsBalance >= savingsTarget && investmentBalance > 0
      ? 20
      : 0;

  const score = Math.min(
    100,
    Math.round(emergencyScore + savingsScore + investmentScore),
  );

  const savingsMet = emergencyMet && savingsBalance >= savingsTarget;
  const stage: HealthStage =
    savingsMet && investmentBalance > 0
      ? "investment"
      : savingsMet
        ? "savings"
        : "emergency";

  const label =
    score >= 90
      ? "Sangat sehat"
      : score >= 70
        ? "Sehat"
        : score >= 40
          ? "Cukup"
          : "Perlu perhatian";

  return {
    score,
    stage,
    label,
    emergencyScore,
    savingsScore,
    investmentScore,
    emergencyRatio,
    emergencyIdealProgress,
    savingsRatio,
    emergencyMonthsCovered,
    emergencyTarget,
    emergencyIdealTarget,
    savingsTarget,
    emergencyGap: Math.max(0, emergencyTarget - emergencyBalance),
    savingsGap: Math.max(0, savingsTarget - savingsBalance),
    minMonths,
    maxMonths,
    multiplier,
  };
}
