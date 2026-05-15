"use client";

import * as React from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";
import { cn } from "@/lib/utils";
import { ChartCard } from "@/components/shared/chart-card";

const STATUS_COLORS: Record<string, string> = {
  COMPLETED: "#22c55e",
  FAILED: "#ef4444",
  RINGING: "#f59e0b",
  BUSY: "#6b7280",
  NO_ANSWER: "#3b82f6",
  CANCELLED: "#8b5cf6",
};

interface CallMetricsProps {
  dailyCalls: { date: string; count: number }[];
  statusDistribution: { status: string; count: number }[];
  className?: string;
}

export function CallMetrics({ dailyCalls, statusDistribution, className }: CallMetricsProps) {
  const pieData = statusDistribution.map((d) => ({
    name: d.status,
    value: d.count,
    color: STATUS_COLORS[d.status] || "#6b7280",
  }));

  return (
    <div className={cn("grid gap-6 lg:grid-cols-2", className)}>
      <ChartCard title="Daily Calls">
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={dailyCalls}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#9ca3af" />
            <YAxis tick={{ fontSize: 11 }} stroke="#9ca3af" />
            <Tooltip
              contentStyle={{
                borderRadius: "12px",
                border: "1px solid #e5e7eb",
                boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1)",
              }}
            />
            <Bar dataKey="count" fill="#2563eb" radius={[4, 4, 0, 0]} maxBarSize={40} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Call Status Distribution">
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={pieData}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={100}
              paddingAngle={5}
              dataKey="value"
            >
              {pieData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                borderRadius: "12px",
                border: "1px solid #e5e7eb",
                boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1)",
              }}
              formatter={(value: number) => [value.toLocaleString(), "Calls"]}
            />
            <Legend
              verticalAlign="bottom"
              height={36}
              formatter={(value) => <span className="text-xs text-gray-600">{value}</span>}
            />
          </PieChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}

