"use client";

import * as React from "react";
import {
  CreditCard,
  Search,
  Filter,
  AlertTriangle,
  CheckCircle,
  XCircle,
  PauseCircle,
  RefreshCw,
  MoreHorizontal,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getSubscription } from "@/lib/api";
import { Subscription } from "@/types";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Table, type Column } from "@/components/ui/table";
import { Pagination } from "@/components/ui/pagination";
import { StatCard } from "@/components/shared/stat-card";
import { PageLoader } from "@/components/ui/loading";
import { toast } from "sonner";

interface AdminSubscription {
  id: string;
  organizationName: string;
  organizationId: string;
  planType: string;
  status: string;
  currentPeriodEnd: string;
  aiMinutesUsed: number;
  aiMinutesLimit: number;
  whatsappMessagesUsed: number;
  whatsappMessagesLimit: number;
  teamMembersUsed: number;
  teamMembersLimit: number;
  amount: number;
}

const planFilterOptions = [
  { value: "all", label: "All Plans" },
  { value: "STARTER", label: "Starter" },
  { value: "GROWTH", label: "Growth" },
  { value: "ENTERPRISE", label: "Enterprise" },
];

const statusFilterOptions = [
  { value: "all", label: "All Statuses" },
  { value: "ACTIVE", label: "Active" },
  { value: "PAST_DUE", label: "Past Due" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "EXPIRED", label: "Expired" },
];

const mockSubscriptions: AdminSubscription[] = [
  {
    id: "1", organizationName: "Tech Corp Solutions", organizationId: "org_001",
    planType: "GROWTH", status: "ACTIVE", currentPeriodEnd: "2026-06-15T00:00:00Z",
    aiMinutesUsed: 1200, aiMinutesLimit: 2000,
    whatsappMessagesUsed: 3200, whatsappMessagesLimit: 5000,
    teamMembersUsed: 5, teamMembersLimit: 10, amount: 7999,
  },
  {
    id: "2", organizationName: "Greenfield Realty", organizationId: "org_002",
    planType: "ENTERPRISE", status: "ACTIVE", currentPeriodEnd: "2026-07-01T00:00:00Z",
    aiMinutesUsed: 4500, aiMinutesLimit: 10000,
    whatsappMessagesUsed: 12000, whatsappMessagesLimit: 50000,
    teamMembersUsed: 15, teamMembersLimit: 50, amount: 19999,
  },
  {
    id: "3", organizationName: "Bharat Auto Parts", organizationId: "org_003",
    planType: "STARTER", status: "PAST_DUE", currentPeriodEnd: "2026-04-30T00:00:00Z",
    aiMinutesUsed: 500, aiMinutesLimit: 500,
    whatsappMessagesUsed: 900, whatsappMessagesLimit: 1000,
    teamMembersUsed: 3, teamMembersLimit: 3, amount: 2999,
  },
  {
    id: "4", organizationName: "HealthFirst Clinics", organizationId: "org_004",
    planType: "GROWTH", status: "ACTIVE", currentPeriodEnd: "2026-06-20T00:00:00Z",
    aiMinutesUsed: 800, aiMinutesLimit: 2000,
    whatsappMessagesUsed: 1500, whatsappMessagesLimit: 5000,
    teamMembersUsed: 4, teamMembersLimit: 10, amount: 7999,
  },
  {
    id: "5", organizationName: "EduPrime Academy", organizationId: "org_005",
    planType: "STARTER", status: "CANCELLED", currentPeriodEnd: "2026-03-01T00:00:00Z",
    aiMinutesUsed: 200, aiMinutesLimit: 500,
    whatsappMessagesUsed: 400, whatsappMessagesLimit: 1000,
    teamMembersUsed: 2, teamMembersLimit: 3, amount: 2999,
  },
  {
    id: "6", organizationName: "Swift Logistics", organizationId: "org_006",
    planType: "ENTERPRISE", status: "ACTIVE", currentPeriodEnd: "2026-08-10T00:00:00Z",
    aiMinutesUsed: 8200, aiMinutesLimit: 10000,
    whatsappMessagesUsed: 35000, whatsappMessagesLimit: 50000,
    teamMembersUsed: 28, teamMembersLimit: 50, amount: 19999,
  },
  {
    id: "7", organizationName: "FreshMart Retail", organizationId: "org_007",
    planType: "GROWTH", status: "EXPIRED", currentPeriodEnd: "2026-02-28T00:00:00Z",
    aiMinutesUsed: 1800, aiMinutesLimit: 2000,
    whatsappMessagesUsed: 4800, whatsappMessagesLimit: 5000,
    teamMembersUsed: 8, teamMembersLimit: 10, amount: 7999,
  },
];

const planBadge: Record<string, "primary" | "warning" | "default"> = {
  ENTERPRISE: "primary",
  GROWTH: "warning",
  STARTER: "default",
};

const statusBadge: Record<string, "success" | "warning" | "danger" | "default"> = {
  ACTIVE: "success",
  PAST_DUE: "warning",
  CANCELLED: "danger",
  EXPIRED: "default",
};

export default function AdminSubscriptionsPage() {
  const [currentPage, setCurrentPage] = React.useState(1);
  const [search, setSearch] = React.useState("");
  const [planFilter, setPlanFilter] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("");

  const filteredSubscriptions = mockSubscriptions.filter((sub) => {
    if (search && !sub.organizationName.toLowerCase().includes(search.toLowerCase())) return false;
    if (planFilter && sub.planType !== planFilter) return false;
    if (statusFilter && sub.status !== statusFilter) return false;
    return true;
  });

  const handleUpdatePlan = (sub: AdminSubscription) => {
    toast.info(`Update plan for ${sub.organizationName}`);
  };

  const handleCancel = (sub: AdminSubscription) => {
    toast.error(`Cancel subscription for ${sub.organizationName}`);
  };

  const handleOverrideLimits = (sub: AdminSubscription) => {
    toast.info(`Override limits for ${sub.organizationName}`);
  };

  const activeCount = mockSubscriptions.filter((s) => s.status === "ACTIVE").length;
  const pastDueCount = mockSubscriptions.filter((s) => s.status === "PAST_DUE").length;
  const totalMRR = mockSubscriptions
    .filter((s) => s.status === "ACTIVE")
    .reduce((sum, s) => sum + s.amount, 0);

  const columns: Column<AdminSubscription>[] = [
    {
      key: "organization",
      header: "Organization",
      render: (sub) => (
        <span className="text-sm font-medium text-gray-900">{sub.organizationName}</span>
      ),
    },
    {
      key: "plan",
      header: "Plan",
      render: (sub) => (
        <Badge variant={planBadge[sub.planType] || "default"} size="sm">{sub.planType}</Badge>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (sub) => (
        <Badge variant={statusBadge[sub.status] || "default"} size="sm">{sub.status}</Badge>
      ),
    },
    {
      key: "usage",
      header: "AI Minutes",
      render: (sub) => (
        <div className="flex items-center gap-2">
          <div className="h-1.5 w-16 rounded-full bg-gray-200 overflow-hidden">
            <div
              className={cn(
                "h-full rounded-full",
                sub.aiMinutesUsed >= sub.aiMinutesLimit ? "bg-red-500" : "bg-blue-500",
              )}
              style={{ width: `${Math.min((sub.aiMinutesUsed / sub.aiMinutesLimit) * 100, 100)}%` }}
            />
          </div>
          <span className="text-xs text-gray-600">{sub.aiMinutesUsed}/{sub.aiMinutesLimit}</span>
        </div>
      ),
    },
    {
      key: "renews",
      header: "Renews",
      render: (sub) => (
        <span className="text-sm text-gray-600">{formatDate(sub.currentPeriodEnd, "short")}</span>
      ),
    },
    {
      key: "amount",
      header: "Amount",
      render: (sub) => (
        <span className="text-sm font-semibold text-gray-900">{formatCurrency(sub.amount)}</span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (sub) => (
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="xs" onClick={() => handleUpdatePlan(sub)}>
            <RefreshCw className="h-3.5 w-3.5" />
          </Button>
          {sub.status !== "CANCELLED" && (
            <Button variant="ghost" size="xs" onClick={() => handleCancel(sub)}>
              <XCircle className="h-3.5 w-3.5 text-red-500" />
            </Button>
          )}
          <Button variant="ghost" size="xs" onClick={() => handleOverrideLimits(sub)}>
            <MoreHorizontal className="h-3.5 w-3.5" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Subscription Management</h1>
        <p className="text-sm text-gray-500 mt-1">
          Manage all organization subscriptions, plans, and billing
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={<CreditCard className="h-5 w-5" />}
          label="Total Subscriptions"
          value={mockSubscriptions.length}
          trend={{ value: 3, isUp: true }}
        />
        <StatCard
          icon={<CheckCircle className="h-5 w-5" />}
          label="Active"
          value={activeCount}
          trend={{ value: 5, isUp: true }}
        />
        <StatCard
          icon={<AlertTriangle className="h-5 w-5" />}
          label="Past Due"
          value={pastDueCount}
          trend={{ value: 1, isUp: false }}
        />
        <StatCard
          icon={<CreditCard className="h-5 w-5" />}
          label="Monthly MRR"
          value={formatCurrency(totalMRR)}
          trend={{ value: 12, isUp: true }}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Subscriptions</CardTitle>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm">
              <Filter className="h-4 w-4 mr-1" /> Export
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <Input
              placeholder="Search organization..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="max-w-xs"
            />
            <Select
              value={planFilter}
              onValueChange={setPlanFilter}
              options={planFilterOptions}
              className="w-36"
            />
            <Select
              value={statusFilter}
              onValueChange={setStatusFilter}
              options={statusFilterOptions}
              className="w-36"
            />
          </div>

          <Table
            columns={columns}
            data={filteredSubscriptions}
            getId={(sub) => sub.id}
            emptyMessage="No subscriptions found"
          />

          <Pagination
            currentPage={currentPage}
            totalPages={1}
            onPageChange={setCurrentPage}
          />
        </CardContent>
      </Card>
    </div>
  );
}
