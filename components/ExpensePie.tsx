"use client";

import {
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { formatRupiah } from "@/lib/format";
import type { ExpenseDistributionRow } from "@/lib/queries";

const COLORS = [
  "#dc2626",
  "#f97316",
  "#eab308",
  "#22c55e",
  "#3b82f6",
  "#a855f7",
  "#ec4899",
  "#14b8a6",
];

interface ExpensePieProps {
  data: ExpenseDistributionRow[];
}

function PieTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{
    payload: { name: string; value: number; percentage: number };
  }>;
}) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-xl border border-[#eadfdd] bg-white p-2 text-sm shadow-sm">
      <p className="font-semibold text-[#2a1f1f]">{item.name}</p>
      <p className="text-[#4a3a3a]">{formatRupiah(item.value)}</p>
      <p className="text-[#7a6a6a]">{item.percentage}%</p>
    </div>
  );
}

export function ExpensePie({ data }: ExpensePieProps) {
  const chartData = data.map((d) => ({
    name: d.category,
    value: Number(d.total) || 0,
    percentage: Number(d.percentage) || 0,
  }));
  const largestValue = Math.max(0, ...chartData.map((d) => d.value));

  return (
    <div className="min-w-0 overflow-hidden">
      <ResponsiveContainer width="100%" height={300} minWidth={0}>
        <PieChart>
          <Pie
            data={chartData}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            outerRadius="34%"
            stroke="none"
          >
            {chartData.map((entry, index) => (
              <Cell
                key={`${entry.name}-${index}`}
                fill={COLORS[index % COLORS.length]}
                stroke={entry.value === largestValue ? "#18181b" : "none"}
                strokeWidth={entry.value === largestValue ? 3 : 0}
              />
            ))}
          </Pie>
          <Tooltip content={<PieTooltip />} />
          <Legend wrapperStyle={{ fontSize: "11px", lineHeight: "18px" }} />
        </PieChart>
      </ResponsiveContainer>
      <table className="sr-only">
        <caption>Distribusi pengeluaran</caption>
        <thead>
          <tr>
            <th>Kategori</th>
            <th>Nominal</th>
            <th>Persentase</th>
          </tr>
        </thead>
        <tbody>
          {chartData.map((d) => (
            <tr key={d.name}>
              <td>{d.name}</td>
              <td>{formatRupiah(d.value)}</td>
              <td>{d.percentage}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

