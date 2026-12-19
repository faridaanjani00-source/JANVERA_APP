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

  return (
    <div>
      <ResponsiveContainer width="100%" height={320}>
        <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
          <XAxis dataKey="name" />
          <YAxis tickFormatter={(v: number) => formatRupiah(v)} width={90} />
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
