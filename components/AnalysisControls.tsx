"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

interface AnalysisControlsProps {
  years: number[];
  currentYear: number;
  period: string;
  year: number;
  start?: string;
  end?: string;
}

export function AnalysisControls({
  years,
  currentYear,
  period,
  year,
  start,
  end,
}: AnalysisControlsProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [customStart, setCustomStart] = useState(start?.slice(0, 10) ?? "");
  const [customEnd, setCustomEnd] = useState(end?.slice(0, 10) ?? "");

  function update(next: Record<string, string>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(next)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    router.push(`/analisis?${params.toString()}`);
  }

  return (
    <div className="mt-4 grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-3">
      <label className="text-xs text-[#6a5a5a]">
        Tahun arus kas
        <select
          value={year}
          onChange={(e) => update({ year: e.target.value })}
          className="mt-1 w-full rounded-xl border border-[#dccfcc] bg-white px-2 py-2 text-sm text-[#2a1f1f]"
        >
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </label>
      <label className="text-xs text-[#6a5a5a]">
        Periode pengeluaran
        <select
          value={period}
          onChange={(e) => update({ period: e.target.value })}
          className="mt-1 w-full rounded-xl border border-[#dccfcc] bg-white px-2 py-2 text-sm text-[#2a1f1f]"
        >
          <option value="month">Bulan ini</option>
          <option value="3m">3 bulan terakhir</option>
          <option value="year">Tahun ini</option>
          <option value="custom">Kustom</option>
        </select>
      </label>
      {period === "custom" && (
        <div className="grid grid-cols-1 gap-2 sm:col-span-3 sm:grid-cols-2">
          <label className="text-xs text-[#6a5a5a]">
            Mulai
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#dccfcc] bg-white px-2 py-2 text-sm text-[#2a1f1f]"
            />
          </label>
          <label className="text-xs text-[#6a5a5a]">
            Sampai
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#dccfcc] bg-white px-2 py-2 text-sm text-[#2a1f1f]"
            />
          </label>
          <button
            type="button"
            onClick={() =>
              update({
                start: `${customStart}T00:00:00+07:00`,
                end: `${customEnd}T23:59:59+07:00`,
              })
            }
            className="rounded-xl bg-[#6f1d2a] px-3 py-3 text-sm font-semibold text-white hover:bg-[#54131e] sm:col-span-2"
          >
            Terapkan
          </button>
        </div>
      )}
      {currentYear !== year && (
        <button
          type="button"
          onClick={() => update({ year: String(currentYear) })}
          className="self-end rounded-xl border border-[#dccfcc] px-3 py-2 text-sm text-[#4a3a3a] hover:bg-[#fbf7f6]"
        >
          Kembali ke tahun ini
        </button>
      )}
    </div>
  );
}

