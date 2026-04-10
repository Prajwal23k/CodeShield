"use client";

import { useState } from "react";

interface ComponentData {
  file_path: string;
  complexity_score: number;
  churn_rate: number;
  bus_factor: number;
  composite_risk: number;
  failure_probability_90d: number;
}

interface ComponentTableProps {
  data: ComponentData[];
}

type SortKey = keyof ComponentData;

export default function ComponentTable({ data }: ComponentTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>("failure_probability_90d");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const sortedData = [...data].sort((a, b) => {
    const aVal = a[sortKey] as number;
    const bVal = b[sortKey] as number;
    return sortDir === "asc" ? aVal - bVal : bVal - aVal;
  });

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  };

  const getSortIndicator = (key: SortKey) => {
    if (sortKey !== key) return null;
    return sortDir === "asc" ? " ↑" : " ↓";
  };

  const getRiskColor = (value: number) => {
    if (value < 30) return "text-green-600";
    if (value < 60) return "text-yellow-600";
    if (value < 80) return "text-orange-600";
    return "text-red-600";
  };

  return (
    <div className="overflow-x-auto w-full">
      <table className="min-w-full divide-y divide-white/10">
        <thead className="bg-black/30">
          <tr>
            {[
              { key: "file_path", label: "File Path" },
              { key: "complexity_score", label: "Complexity" },
              { key: "churn_rate", label: "Churn" },
              { key: "bus_factor", label: "Bus Factor" },
              { key: "composite_risk", label: "Risk Score" },
              { key: "failure_probability_90d", label: "90d Failure %" },
            ].map(({ key, label }) => (
              <th
                key={key}
                onClick={() => handleSort(key as SortKey)}
                className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider cursor-pointer hover:text-white transition-colors"
              >
                {label}
                {getSortIndicator(key as SortKey)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-transparent divide-y divide-white/5">
          {sortedData.map((item, idx) => (
            <tr key={idx} className="hover:bg-white/5 transition-colors">
              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-white truncate max-w-[250px]">
                {item.file_path}
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                {item.complexity_score.toFixed(1)}
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                {item.churn_rate.toFixed(1)}%
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                {item.bus_factor}
              </td>
              <td className={`px-6 py-4 whitespace-nowrap text-sm font-medium ${getRiskColor(item.composite_risk)}`}>
                {item.composite_risk.toFixed(1)}
              </td>
              <td className={`px-6 py-4 whitespace-nowrap text-sm font-bold ${getRiskColor(item.failure_probability_90d * 100)}`}>
                {(item.failure_probability_90d * 100).toFixed(1)}%
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}