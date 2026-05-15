"use client";

import * as React from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import {
  TrendingUp,
  Users,
  Phone,
  MessageCircle,
  DollarSign,
  Clock,
  Target,
  Activity,
  Calendar,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getAnalytics } from "@/lib/api";
import { AnalyticsData } from "@/types";
import { cn, formatCurrency, formatDate, generateColor } from "@/lib/utils";
import { StatCard } from "@/components/shared/stat-card";
import { ChartCard } from "@/components/shared/chart-card";
import { LeadFunnel } from "@/components/analytics/lead-funnel";
import { CallMetrics } from "@/components/analytics/call-metrics";
import { TeamLeaderboard } from "@/components/analytics/team-leaderboard";
import { RevenueChart } from "@/components/analytics/revenue-chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageLoader } from "@/components/ui/loading";

const dateRangeOptions = [
  { value: "this-week", label: "This Week" },
  { value: "this-month", label: "This Month" },
  { value: "this-quarter", label: "This Quarter" },
  { value: "custom", label: "Custom" },
];

export default function AnalyticsPage() {
  const [dateRange, setDateRange] = React.useState("this-month");

  const { data: analytics, isLoading, error } = useQuery({
    queryKey: ["analytics", "dashboard", dateRange],
    queryFn: () => getAnalytics("dashboard", { range: dateRange }),
    select: (res) => res.data as AnalyticsData,
  });

  const { data: campaignData } = useQuery({
    queryKey: ["analytics", "campaigns", dateRange],
    queryFn: () => getAnalytics("campaigns", { range: dateRange }),
    select: (res) => res.data?.campaignROI || [],
  });

  if (isLoading) return <PageLoader />;

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Activity className="h-12 w-12 text-red-400 mb-4" />
        <h2 className="text-lg font-semibold text-gray-900">Failed to load analytics</h2>
        <p className="text-sm text-gray-500 mt-1">Please try again later</p>
      </div>
    );
  }

  const statusDistribution = [
    { status: "COMPLETED", count: Math.round((analytics?.callsCompleted || 0) * 0.6) },
    { status: "FAILED", count: Math.round((analytics?.callsCompleted || 0) * 0.1) },
    { status: "RINGING", count: Math.round((analytics?.callsCompleted || 0) * 0.15) },
    { status: "NO_ANSWER", count: Math.round((analytics?.callsCompleted || 0) * 0.15) },
  ];

  const placeholderRevenue = Array.from({ length: 30 }, (_, i) => ({
    date: new Date(Date.now() - (29 - i) * 86400000).toLocaleDateString("en-IN", { day: "2-digit", month: "short" }),
    revenue: Math.floor(Math.random() * 50000) + 10000,
  }));

  const campaignROI = campaignData?.length > 0
    ? campaignData
    : [
        { campaignId: "1", name: "Summer Campaign", roi: 320 },
        { campaignId: "2", name: "Festive Offer", roi: 280 },
        { campaignId: "3", name: "Referral Program", roi: 450 },
        { campaignId: "4", name: "Email Blast", roi: 150 },
      ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
          <p className="text-sm text-gray-500 mt-1">
            Track your business performance and metrics
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select
            value={dateRange}
            onValueChange={setDateRange}
            options={dateRangeOptions}
            className="w-40"
          />
          <Button variant="outline" size="sm">
            <Calendar className="h-4 w-4 mr-1" /> Custom Range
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
          icon={<Target className="h-5 w-5" />}
          label="Conversion Rate"
          value={`${analytics?.callConversionRate || 0}%`}
          subtitle="Lead to close"
          trend={{ value: 3, isUp: true }}
        />
        <StatCard
          icon={<DollarSign className="h-5 w-5" />}
          label="Revenue"
          value={formatCurrency(analytics?.revenueGenerated || 0)}
          subtitle="This period"
          trend={{ value: 18, isUp: true }}
        />
        <StatCard
          icon={<Clock className="h-5 w-5" />}
          label="Avg Response Time"
          value="2.4 min"
          subtitle="Across all channels"
          trend={{ value: 8, isUp: false }}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <LeadFunnel data={analytics?.leadFunnel || []} />
        <RevenueChart data={placeholderRevenue} />
      </div>

      <CallMetrics
        dailyCalls={analytics?.dailyCalls || []}
        statusDistribution={statusDistribution}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard title="WhatsApp Analytics">
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="rounded-xl bg-green-50 p-4 text-center">
              <MessageCircle className="h-6 w-6 text-[#25D366] mx-auto mb-2" />
              <p className="text-2xl font-bold text-gray-900">
                {analytics?.whatsappMessages?.toLocaleString() || "0"}
              </p>
              <p className="text-xs text-gray-500 mt-1">Total Messages</p>
            </div>
            <div className="rounded-xl bg-blue-50 p-4 text-center">
              <TrendingUp className="h-6 w-6 text-blue-600 mx-auto mb-2" />
              <p className="text-2xl font-bold text-gray-900">
                {analytics?.whatsappResponseRate || 0}%
              </p>
              <p className="text-xs text-gray-500 mt-1">Response Rate</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart
              data={analytics?.dailyCalls?.map((d) => ({
                date: d.date,
                messages: Math.floor(d.count * 1.5),
              })) || []}
            >
              <defs>
                <linearGradient id="waGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#25D366" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#25D366" stopOpacity={0} />
                </linearGradient>
              </defs>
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
              <Area
                type="monotone"
                dataKey="messages"
                stroke="#25D366"
                strokeWidth={2}
                fill="url(#waGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <TeamLeaderboard
          members={(analytics?.teamPerformance || []).map((m) => ({
            ...m,
            avatarUrl: undefined,
            conversionRate: m.conversions > 0 ? Math.round((m.conversions / m.leads) * 100) : 0,
          }))}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Campaign ROI</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={campaignROI} layout="vertical" margin={{ left: 100 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11 }} stroke="#9ca3af" />
                <YAxis
                  dataKey="name"
                  type="category"
                  tick={{ fontSize: 11 }}
                  stroke="#9ca3af"
                  width={120}
                />
                <Tooltip
                  formatter={(value: number) => [`${value}%`, "ROI"]}
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #e5e7eb",
                    boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1)",
                  }}
                />
                <Bar dataKey="roi" radius={[0, 6, 6, 0]} maxBarSize={32}>
                  {campaignROI.map((_data: any, idx: number) => (
                    <Cell key={idx} fill={generateColor(idx)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Channel Performance</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={[
                    { name: "AI Calls", value: 45, color: "#2563eb" },
                    { name: "WhatsApp", value: 30, color: "#25D366" },
                    { name: "Email", value: 15, color: "#f59e0b" },
                    { name: "Website", value: 10, color: "#8b5cf6" },
                  ]}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {[
                    { name: "AI Calls", value: 45, color: "#2563eb" },
                    { name: "WhatsApp", value: 30, color: "#25D366" },
                    { name: "Email", value: 15, color: "#f59e0b" },
                    { name: "Website", value: 10, color: "#8b5cf6" },
                  ].map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number) => [`${value}%`, "Share"]}
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #e5e7eb",
                    boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1)",
                  }}
                />
                <Legend
                  verticalAlign="bottom"
                  height={36}
                  formatter={(value) => <span className="text-xs text-gray-600">{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
