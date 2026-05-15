"use client";

import * as React from "react";
import {
  DollarSign,
  TrendingUp,
  IndianRupee,
  FileText,
  Download,
  AlertTriangle,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getAnalytics } from "@/lib/api";
import { RevenueAnalytics } from "@/components/admin/revenue-analytics";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StatCard } from "@/components/shared/stat-card";
import { PageLoader } from "@/components/ui/loading";
import { formatCurrency, formatDate } from "@/lib/utils";
import { toast } from "sonner";

const revenueByPlan = [
  { plan: "Enterprise", count: 12, revenue: 240000, color: "#6366f1" },
  { plan: "Growth", count: 18, revenue: 144000, color: "#f59e0b" },
  { plan: "Starter", count: 12, revenue: 36000, color: "#3b82f6" },
];

const pendingInvoices = [
  { id: "1", org: "Bharat Auto Parts", amount: 2999, dueDate: "2026-05-15", daysOverdue: 15 },
  { id: "2", org: "FreshMart Retail", amount: 7999, dueDate: "2026-05-01", daysOverdue: 29 },
  { id: "3", org: "EduPrime Academy", amount: 2999, dueDate: "2026-04-20", daysOverdue: 40 },
];

const payoutSummary = [
  { month: "Jan", amount: 385000, status: "paid" },
  { month: "Feb", amount: 402000, status: "paid" },
  { month: "Mar", amount: 425000, status: "paid" },
  { month: "Apr", amount: 468000, status: "pending" },
  { month: "May", amount: 485000, status: "pending" },
];

const mockRevenueData = Array.from({ length: 30 }, (_, i) => ({
  date: new Date(Date.now() - (29 - i) * 86400000).toLocaleDateString("en-IN", { day: "2-digit", month: "short" }),
  revenue: Math.floor(Math.random() * 30000) + 10000,
}));

export default function AdminRevenuePage() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin", "revenue"],
    queryFn: () => getAnalytics("revenue"),
    select: (res) => res.data,
  });

  if (isLoading) return <PageLoader />;

  const totalPendingAmount = pendingInvoices.reduce((s, i) => s + i.amount, 0);
  const totalPayoutPending = payoutSummary
    .filter((p) => p.status === "pending")
    .reduce((s, p) => s + p.amount, 0);

  const handleExport = () => {
    toast.success("Exporting revenue report...");
  };

  return (
    <div className="space-y-6">
      <RevenueAnalytics
        revenueData={mockRevenueData}
        mrr={485000}
        churnRate={4.2}
        topCustomers={[
          { id: "org_001", name: "Tech Corp Solutions", revenue: 7999, plan: "Growth" },
          { id: "org_002", name: "Greenfield Realty", revenue: 19999, plan: "Enterprise" },
          { id: "org_006", name: "Swift Logistics", revenue: 19999, plan: "Enterprise" },
          { id: "org_004", name: "HealthFirst Clinics", revenue: 7999, plan: "Growth" },
        ]}
        totalCustomers={42}
        newCustomers={5}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Revenue by Plan</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {revenueByPlan.map((item) => (
                <div key={item.plan} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <div className="h-3 w-3 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="font-medium text-gray-900">{item.plan}</span>
                      <span className="text-gray-500">({item.count} orgs)</span>
                    </div>
                    <span className="font-semibold text-gray-900">{formatCurrency(item.revenue)}</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-gray-200 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${(item.revenue / revenueByPlan.reduce((s, r) => s + r.revenue, 0)) * 100}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                </div>
              ))}
              <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                <span className="text-sm font-semibold text-gray-900">Total</span>
                <span className="text-lg font-bold text-gray-900">
                  {formatCurrency(revenueByPlan.reduce((s, r) => s + r.revenue, 0))}/mo
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Pending Invoices</CardTitle>
            <Badge variant="warning" size="sm">{pendingInvoices.length} pending</Badge>
          </CardHeader>
          <CardContent>
            {pendingInvoices.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-6">No pending invoices</p>
            ) : (
              <div className="divide-y divide-gray-100">
                {pendingInvoices.map((inv) => (
                  <div key={inv.id} className="flex items-center justify-between py-3">
                    <div>
                      <p className="text-sm font-medium text-gray-900">{inv.org}</p>
                      <p className="text-xs text-gray-500">{formatCurrency(inv.amount)} · Due {formatDate(inv.dueDate, "short")}</p>
                    </div>
                    <div className="text-right">
                      <Badge variant="danger" size="sm">{inv.daysOverdue}d overdue</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {pendingInvoices.length > 0 && (
              <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700">Total Outstanding</span>
                <span className="text-lg font-bold text-red-600">{formatCurrency(totalPendingAmount)}</span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Payout Summary</CardTitle>
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="h-4 w-4 mr-1" /> Export Report
          </Button>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">Month</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-gray-500">Amount</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-gray-500">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {payoutSummary.map((payout) => (
                  <tr key={payout.month} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{payout.month}</td>
                    <td className="px-4 py-3 text-sm font-semibold text-gray-900 text-right">
                      {formatCurrency(payout.amount)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Badge variant={payout.status === "paid" ? "success" : "warning"} size="sm">
                        {payout.status === "paid" ? "Paid" : "Pending"}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
            <span className="text-sm text-gray-600">Pending payout</span>
            <span className="text-lg font-bold text-gray-900">{formatCurrency(totalPayoutPending)}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
