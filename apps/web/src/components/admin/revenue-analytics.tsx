"use client";

import * as React from "react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { TrendingUp, TrendingDown, DollarSign, Users, RefreshCw, AlertTriangle } from "lucide-react";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { StatCard } from "@/components/shared/stat-card";
import { ChartCard } from "@/components/shared/chart-card";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface RevenueAnalyticsProps {
  revenueData: { date: string; revenue: number }[];
  mrr: number;
  churnRate: number;
  topCustomers: { id: string; name: string; revenue: number; plan: string }[];
  totalCustomers: number;
  newCustomers: number;
  className?: string;
}

export function RevenueAnalytics({
  revenueData,
  mrr,
  churnRate,
  topCustomers,
  totalCustomers,
  newCustomers,
  className,
}: RevenueAnalyticsProps) {
  return (
    <div className={cn("space-y-6", className)}>
      <h1 className="text-2xl font-bold text-gray-900">Revenue Analytics</h1>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={<DollarSign className="h-5 w-5" />}
          label="Monthly Recurring Revenue (MRR)"
          value={formatCurrency(mrr)}
          trend={{ value: 12, isUp: true }}
        />
        <StatCard
          icon={<TrendingUp className="h-5 w-5" />}
          label="Churn Rate"
          value={`${churnRate}%`}
          trend={{ value: 0.5, isUp: false }}
        />
        <StatCard
          icon={<Users className="h-5 w-5" />}
          label="Total Customers"
          value={totalCustomers?.toLocaleString() || "0"}
          trend={{ value: 8, isUp: true }}
        />
        <StatCard
          icon={<RefreshCw className="h-5 w-5" />}
          label="New Customers (This Month)"
          value={newCustomers?.toLocaleString() || "0"}
          trend={{ value: 15, isUp: true }}
        />
      </div>

      <ChartCard
        title="Revenue Trend"
        filter={{
          options: [
            { value: "30d", label: "Last 30 days" },
            { value: "90d", label: "Last 90 days" },
            { value: "1y", label: "Last year" },
            { value: "all", label: "All time" },
          ],
          value: "30d",
          onChange: () => {},
        }}
      >
        <ResponsiveContainer width="100%" height={350}>
          <AreaChart data={revenueData}>
            <defs>
              <linearGradient id="revenueGradientAdmin" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#2563eb" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#9ca3af" />
            <YAxis
              tick={{ fontSize: 11 }}
              stroke="#9ca3af"
              tickFormatter={(value) => `₹${(value / 1000).toFixed(0)}K`}
            />
            <Tooltip
              contentStyle={{
                borderRadius: "12px",
                border: "1px solid #e5e7eb",
                boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1)",
              }}
              formatter={(value: number) => [formatCurrency(value), "Revenue"]}
            />
            <Area
              type="monotone"
              dataKey="revenue"
              stroke="#2563eb"
              strokeWidth={2}
              fill="url(#revenueGradientAdmin)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </ChartCard>

      <Card>
        <CardHeader>
          <CardTitle>Top Customers</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">Customer</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">Plan</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-gray-500">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {topCustomers.map((customer) => (
                  <tr key={customer.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{customer.name}</td>
                    <td className="px-4 py-3">
                      <Badge variant="primary" size="sm">{customer.plan}</Badge>
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold text-gray-900 text-right">
                      {formatCurrency(customer.revenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

