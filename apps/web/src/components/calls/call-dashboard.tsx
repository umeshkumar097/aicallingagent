"use client";

import * as React from "react";
import { Phone, PhoneOff, Clock, TrendingUp, Plus } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { useCallStore } from "@/store";
import { Call } from "@/types";
import { StatCard } from "@/components/shared/stat-card";
import { ChartCard } from "@/components/shared/chart-card";
import { CallLogCard } from "@/components/shared/call-log-card";
import { Button } from "@/components/ui/button";

interface CallDashboardProps {
  totalCalls: number;
  completedCalls: number;
  avgDuration: number;
  conversionRate: number;
  dailyCallData: { date: string; count: number }[];
  recentCalls: Call[];
  isLoading?: boolean;
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}m ${s}s`;
}

export function CallDashboard({
  totalCalls,
  completedCalls,
  avgDuration,
  conversionRate,
  dailyCallData,
  recentCalls,
  isLoading,
}: CallDashboardProps) {
  const { setCallModalOpen } = useCallStore();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Call Dashboard</h1>
        <Button onClick={() => setCallModalOpen(true)}>
          <Phone className="h-4 w-4 mr-2" /> New AI Call
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={<Phone className="h-5 w-5" />}
          label="Total Calls"
          value={totalCalls?.toLocaleString() || "0"}
          trend={{ value: 12, isUp: true }}
        />
        <StatCard
          icon={<PhoneOff className="h-5 w-5" />}
          label="Completed"
          value={completedCalls?.toLocaleString() || "0"}
          trend={{ value: 8, isUp: true }}
        />
        <StatCard
          icon={<Clock className="h-5 w-5" />}
          label="Avg Duration"
          value={formatDuration(avgDuration) || "0m 0s"}
        />
        <StatCard
          icon={<TrendingUp className="h-5 w-5" />}
          label="Conversion Rate"
          value={`${conversionRate || 0}%`}
          trend={{ value: 3, isUp: true }}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ChartCard
            title="Call Activity"
            filter={{
              options: [
                { value: "7d", label: "Last 7 days" },
                { value: "30d", label: "Last 30 days" },
                { value: "90d", label: "Last 90 days" },
              ],
              value: "7d",
              onChange: () => {},
            }}
          >
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={dailyCallData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="#9ca3af" />
                <YAxis tick={{ fontSize: 12 }} stroke="#9ca3af" />
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #e5e7eb",
                    boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1)",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="count"
                  stroke="#2563eb"
                  strokeWidth={2}
                  dot={{ r: 4, fill: "#2563eb" }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>

        <div>
          <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h3 className="text-sm font-semibold text-gray-900">Recent Calls</h3>
              <Button variant="ghost" size="xs">View All</Button>
            </div>
            <div className="divide-y divide-gray-100">
              {recentCalls?.slice(0, 5).map((call) => (
                <div key={call.id} className="px-6 py-3">
                  <CallLogCard call={call} />
                </div>
              ))}
              {(!recentCalls || recentCalls.length === 0) && (
                <p className="px-6 py-8 text-sm text-gray-400 text-center">No recent calls</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
