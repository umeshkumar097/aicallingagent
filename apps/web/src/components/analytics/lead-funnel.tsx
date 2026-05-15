"use client";

import * as React from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList } from "recharts";
import { getStageColor, getStageLabel } from "@/lib/utils";
import { ChartCard } from "@/components/shared/chart-card";

interface LeadFunnelProps {
  data: { stage: string; count: number }[];
  className?: string;
}

export function LeadFunnel({ data, className }: LeadFunnelProps) {
  const chartData = data.map((d) => ({
    name: getStageLabel(d.stage),
    value: d.count,
    fill: getStageColor(d.stage),
  }));

  return (
    <ChartCard title="Lead Funnel" className={className}>
      <ResponsiveContainer width="100%" height={400}>
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ top: 5, right: 30, left: 100, bottom: 5 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
          <XAxis type="number" tick={{ fontSize: 12 }} stroke="#9ca3af" />
          <YAxis
            type="category"
            dataKey="name"
            tick={{ fontSize: 12 }}
            stroke="#9ca3af"
            width={100}
          />
          <Tooltip
            contentStyle={{
              borderRadius: "12px",
              border: "1px solid #e5e7eb",
              boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1)",
            }}
            formatter={(value: number) => [value.toLocaleString(), "Leads"]}
          />
          <Bar dataKey="value" radius={[0, 8, 8, 0]} maxBarSize={40}>
            <LabelList dataKey="value" position="right" className="text-xs font-medium fill-gray-700" />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
