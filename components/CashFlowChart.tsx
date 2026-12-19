"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatRupiah } from "@/lib/format";
import type { CashFlowRow } from "@/lib/queries";

interface CashFlowChartProps {
  data: CashFlowRow[];
  year: number;
}

export function CashFlowChart({ data, year }: CashFlowChartProps) {
  const chartData = data.map((d) => ({
    name: new Date(year, (d.month ?? 1) - 1, 1).toLocaleDateString("id-ID", {
      month: "short",
    }),
    Pemasukan: Number(d.income) || 0,
    Pengeluaran: Number(d.expense) || 0,
  }));

  const compactRupiah = (value: number) => {
    const amount = Number(value) || 0;
    if (Math.abs(amount) >= 1_000_000_000) return `Rp ${(amount / 1_000_000_000).toFixed(1)}M`;
    if (Math.abs(amount) >= 1_000_000) return `Rp ${(amount / 1_000_000).toFixed(1)}jt`;
    if (Math.abs(amount) >= 1_000) return `Rp ${(amount / 1_000).toFixed(0)}rb`;
    return `Rp ${amount}`;
  };

  return (
    <div className="min-w-0 overflow-hidden">
      <ResponsiveContainer width="100%" height={280} minWidth={0}>
        <BarChart data={chartData} margin={{ top: 8, right: 4, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
          <XAxis dataKey="name" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
          <YAxis tickFormatter={compactRupiah} width={58} tick={{ fontSize: 10 }} />
          <Tooltip formatter={(value) => formatRupiah(Number(value))} />
          <Legend />
          <Bar dataKey="Pemasukan" fill="#16a34a" />
          <Bar dataKey="Pengeluaran" fill="#dc2626" />
        </BarChart>
      </ResponsiveContainer>
      <table className="sr-only">
        <caption>Arus kas {year} dalam Rupiah</caption>
        <thead>
          <tr>
            <th>Bulan</th>
            <th>Pemasukan</th>
            <th>Pengeluaran</th>
          </tr>
        </thead>
        <tbody>
          {chartData.map((d) => (
            <tr key={d.name}>
              <td>{d.name}</td>
              <td>{formatRupiah(d.Pemasukan)}</td>
              <td>{formatRupiah(d.Pengeluaran)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
