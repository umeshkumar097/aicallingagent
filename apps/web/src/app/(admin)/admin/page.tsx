"use client";

import * as React from "react";
import {
  Building2,
  Users,
  IndianRupee,
  CreditCard,
  Activity,
  AlertTriangle,
  CheckCircle,
  XCircle,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { useQuery } from "@tanstack/react-query";
import { getAnalytics } from "@/lib/api";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { StatCard } from "@/components/shared/stat-card";
import { ChartCard } from "@/components/shared/chart-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { PageLoader } from "@/components/ui/loading";

const mockRevenueData = Array.from({ length: 12 }, (_, i) => ({
  date: new Date(2025, i, 1).toLocaleDateString("en-IN", { month: "short", year: "2-digit" }),
  revenue: Math.floor(Math.random() * 500000) + 200000,
}));

const mockRegistrations = [
  { id: "1", name: "Tech Corp Solutions", email: "info@techcorp.com", plan: "GROWTH", date: "2h ago", status: "active" },
  { id: "2", name: "Greenfield Realty", email: "sales@greenfield.in", plan: "ENTERPRISE", date: "5h ago", status: "active" },
  { id: "3", name: "Bharat Auto Parts", email: "contact@bharatauto.com", plan: "STARTER", date: "1d ago", status: "active" },
  { id: "4", name: "HealthFirst Clinics", email: "info@healthfirst.in", plan: "GROWTH", date: "2d ago", status: "pending" },
  { id: "5", name: "EduPrime Academy", email: "admin@eduprime.com", plan: "STARTER", date: "3d ago", status: "active" },
];

const systemHealth = [
  { name: "API Servers", status: "operational", uptime: "99.9%", latency: "45ms" },
  { name: "AI Calling Service", status: "operational", uptime: "99.8%", latency: "120ms" },
  { name: "WhatsApp Gateway", status: "operational", uptime: "99.7%", latency: "80ms" },
  { name: "Database Cluster", status: "operational", uptime: "99.95%", latency: "5ms" },
  { name: "WebSocket Server", status: "degraded", uptime: "98.5%", latency: "200ms" },
];

export default function AdminDashboardPage() {
  const { data: analytics, isLoading } = useQuery({
    queryKey: ["admin", "analytics"],
    queryFn: () => getAnalytics("admin"),
    select: (res) => res.data,
  });

  if (isLoading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">
          System overview and platform health monitoring
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={<Building2 className="h-5 w-5" />}
          label="Total Organizations"
          value={(analytics?.totalOrganizations || 48).toLocaleString()}
          trend={{ value: 12, isUp: true }}
        />
        <StatCard
          icon={<Users className="h-5 w-5" />}
          label="Total Users"
          value={(analytics?.totalUsers || 236).toLocaleString()}
          trend={{ value: 8, isUp: true }}
        />
        <StatCard
          icon={<IndianRupee className="h-5 w-5" />}
          label="Total Revenue"
          value={formatCurrency(analytics?.totalRevenue || 4250000)}
          trend={{ value: 22, isUp: true }}
        />
        <StatCard
          icon={<CreditCard className="h-5 w-5" />}
          label="Active Subscriptions"
          value={(analytics?.activeSubscriptions || 42).toLocaleString()}
          subtitle={`${analytics?.churnedThisMonth || 2} churned this month`}
          trend={{ value: 5, isUp: true }}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ChartCard
            title="Revenue Trend"
            filter={{
              options: [
                { value: "30d", label: "Last 30 days" },
                { value: "90d", label: "Last 90 days" },
                { value: "1y", label: "Last year" },
                { value: "all", label: "All time" },
              ],
              value: "1y",
              onChange: () => {},
            }}
          >
            <ResponsiveContainer width="100%" height={350}>
              <AreaChart data={mockRevenueData}>
                <defs>
                  <linearGradient id="adminRevenueGrad" x1="0" y1="0" x2="0" y2="1">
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
                  fill="url(#adminRevenueGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>System Health</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {systemHealth.map((service) => (
                <div key={service.name} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                  <div className="flex items-center gap-2">
                    {service.status === "operational" ? (
                      <CheckCircle className="h-4 w-4 text-green-500" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-yellow-500" />
                    )}
                    <span className="text-sm text-gray-700">{service.name}</span>
                  </div>
                  <div className="text-right">
                    <span className={cn(
                      "text-xs font-medium",
                      service.status === "operational" ? "text-green-600" : "text-yellow-600",
                    )}>
                      {service.uptime}
                    </span>
                    <p className="text-[10px] text-gray-400">{service.latency}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Quick Stats</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">MRR</span>
                <span className="text-sm font-semibold text-gray-900">{formatCurrency(485000)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">ARR</span>
                <span className="text-sm font-semibold text-gray-900">{formatCurrency(5820000)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Churn Rate</span>
                <span className="text-sm font-semibold text-red-600">4.2%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Avg Revenue/Org</span>
                <span className="text-sm font-semibold text-gray-900">{formatCurrency(10104)}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Registrations</CardTitle>
          <Button variant="ghost" size="sm">View All</Button>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">Organization</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">Plan</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">Date</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {mockRegistrations.map((reg) => (
                  <tr key={reg.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div>
                        <p className="text-sm font-medium text-gray-900">{reg.name}</p>
                        <p className="text-xs text-gray-500">{reg.email}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={reg.plan === "ENTERPRISE" ? "primary" : reg.plan === "GROWTH" ? "warning" : "default"} size="sm">
                        {reg.plan}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">{reg.date}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <div className={cn(
                          "h-2 w-2 rounded-full",
                          reg.status === "active" ? "bg-green-500" : "bg-yellow-500",
                        )} />
                        <span className="text-sm text-gray-600 capitalize">{reg.status}</span>
                      </div>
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
