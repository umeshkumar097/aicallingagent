"use client";

import * as React from "react";
import {
  Users,
  Phone,
  MessageCircle,
  TrendingUp,
  Plus,
  PhoneCall,
  Send,
  ArrowUpRight,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { getAnalytics } from "@/lib/api";
import { useAuthStore, useCallStore } from "@/store";
import { AnalyticsData } from "@/types";
import { StatCard } from "@/components/shared/stat-card";
import { ChartCard } from "@/components/shared/chart-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { PageLoader } from "@/components/ui/loading";
import { cn, formatDate, formatPhone, getStageColor, getStageLabel } from "@/lib/utils";

export default function DashboardPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { setCallModalOpen } = useCallStore();

  const { data: analytics, isLoading } = useQuery({
    queryKey: ["analytics", "dashboard"],
    queryFn: () => getAnalytics("dashboard"),
    select: (res) => res.data as AnalyticsData,
  });

  if (isLoading) return <PageLoader />;

  const leadFunnel = analytics?.leadFunnel || [];
  const teamPerformance = analytics?.teamPerformance || [];
  const dailyCalls = analytics?.dailyCalls || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Welcome back, {user?.name || "User"}
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Here&apos;s what&apos;s happening with your business today.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => router.push("/leads")}>
            <Plus className="h-4 w-4 mr-2" /> New Lead
          </Button>
          <Button onClick={() => setCallModalOpen(true)}>
            <Phone className="h-4 w-4 mr-2" /> Start Call
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={<Users className="h-5 w-5" />}
          label="Total Leads"
          value={analytics?.totalLeads?.toLocaleString() || "0"}
          subtitle={`${analytics?.newLeadsThisMonth || 0} new this month`}
          trend={{ value: 12, isUp: true }}
        />
        <StatCard
          icon={<Phone className="h-5 w-5" />}
          label="Active Calls"
          value={analytics?.callsCompleted?.toLocaleString() || "0"}
          subtitle="Completed calls"
          trend={{ value: 8, isUp: true }}
        />
        <StatCard
          icon={<MessageCircle className="h-5 w-5" />}
          label="WhatsApp Messages"
          value={analytics?.whatsappMessages?.toLocaleString() || "0"}
          subtitle={`${analytics?.whatsappResponseRate || 0}% response rate`}
          trend={{ value: 5, isUp: true }}
        />
        <StatCard
          icon={<TrendingUp className="h-5 w-5" />}
          label="Conversion Rate"
          value={`${analytics?.callConversionRate || 0}%`}
          subtitle="Lead to close"
          trend={{ value: 3, isUp: true }}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ChartCard
            title="Lead Funnel"
            filter={{
              options: [
                { value: "all", label: "All Stages" },
                { value: "this-month", label: "This Month" },
                { value: "this-quarter", label: "This Quarter" },
              ],
              value: "all",
              onChange: () => {},
            }}
          >
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={leadFunnel} layout="vertical" margin={{ left: 100 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 12 }} stroke="#9ca3af" />
                <YAxis
                  dataKey="stage"
                  type="category"
                  tick={{ fontSize: 12 }}
                  stroke="#9ca3af"
                  tickFormatter={(value) => getStageLabel(value)}
                />
                <Tooltip
                  formatter={(value: number) => [value, "Leads"]}
                  labelFormatter={(label) => getStageLabel(label)}
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #e5e7eb",
                    boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1)",
                  }}
                />
                <Bar
                  dataKey="count"
                  fill="#2563eb"
                  radius={[0, 6, 6, 0]}
                  barSize={24}
                />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => router.push("/leads")}
              >
                <Plus className="h-4 w-4 mr-2 text-blue-600" /> New Lead
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => setCallModalOpen(true)}
              >
                <PhoneCall className="h-4 w-4 mr-2 text-green-600" /> Start AI Call
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => router.push("/whatsapp")}
              >
                <Send className="h-4 w-4 mr-2 text-[#25D366]" /> Send WhatsApp
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Team Performance</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {teamPerformance.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-4">No team data yet</p>
              ) : (
                teamPerformance.slice(0, 4).map((member) => (
                  <div key={member.userId} className="flex items-center gap-3">
                    <Avatar name={member.name} size="sm" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{member.name}</p>
                      <div className="flex items-center gap-2 text-xs text-gray-500">
                        <span>{member.leads} leads</span>
                        <span>{member.calls} calls</span>
                        <span className="text-green-600">{member.conversions} conv.</span>
                      </div>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-gray-300" />
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
          <Button variant="ghost" size="sm" onClick={() => router.push("/calls")}>
            View All
          </Button>
        </CardHeader>
        <CardContent>
          <div className="divide-y divide-gray-100">
            {dailyCalls.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-8">No recent activity</p>
            ) : (
              dailyCalls.slice(0, 5).map((item, i) => (
                <div key={i} className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-50">
                      <Phone className="h-4 w-4 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {item.count} call{item.count !== 1 ? "s" : ""} completed
                      </p>
                      <p className="text-xs text-gray-500">{item.date}</p>
                    </div>
                  </div>
                  <span className="text-xs text-green-600 font-medium">+{item.count}</span>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
