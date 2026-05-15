"use client";

import * as React from "react";
import { Search, AlertTriangle, Phone, MessageCircle, Users } from "lucide-react";
import { cn, formatCurrency, getStatusColor } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Table, type Column } from "@/components/ui/table";
import { Pagination } from "@/components/ui/pagination";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

interface OrgUsage {
  id: string;
  organizationName: string;
  aiMinutesUsed: number;
  aiMinutesLimit: number;
  whatsappMessagesUsed: number;
  whatsappMessagesLimit: number;
  teamMembersUsed: number;
  teamMembersLimit: number;
  planType: string;
  overage: boolean;
}

const planOptions = [
  { value: "all", label: "All Plans" },
  { value: "STARTER", label: "Starter" },
  { value: "GROWTH", label: "Growth" },
  { value: "ENTERPRISE", label: "Enterprise" },
];

const overageOptions = [
  { value: "all", label: "All" },
  { value: "overage", label: "Overage Only" },
  { value: "normal", label: "Normal Usage" },
];

interface UsageMonitorProps {
  orgs: OrgUsage[];
  isLoading?: boolean;
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  totalItems: number;
  pageSize: number;
}

function UsageCell({ used, limit }: { used: number; limit: number }) {
  const percentage = limit > 0 ? Math.min((used / limit) * 100, 100) : 0;
  const isOver = used >= limit;

  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-16 rounded-full bg-gray-200 overflow-hidden">
        <div
          className={cn("h-full rounded-full", isOver ? "bg-red-500" : "bg-blue-500")}
          style={{ width: `${percentage}%` }}
        />
      </div>
      <span className={cn("text-xs font-medium", isOver ? "text-red-600" : "text-gray-600")}>
        {used?.toLocaleString()} / {limit?.toLocaleString()}
      </span>
    </div>
  );
}

export function UsageMonitor({
  orgs,
  isLoading,
  currentPage,
  totalPages,
  onPageChange,
  totalItems,
  pageSize,
}: UsageMonitorProps) {
  const [search, setSearch] = React.useState("");
  const [planFilter, setPlanFilter] = React.useState("");
  const [overageFilter, setOverageFilter] = React.useState("");

  const filteredOrgs = orgs.filter((o) => {
    if (search && !o.organizationName.toLowerCase().includes(search.toLowerCase())) return false;
    if (planFilter && o.planType !== planFilter) return false;
    if (overageFilter === "overage" && !o.overage) return false;
    if (overageFilter === "normal" && o.overage) return false;
    return true;
  });

  const columns: Column<OrgUsage>[] = [
    {
      key: "organization",
      header: "Organization",
      render: (org) => (
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-gray-900">{org.organizationName}</span>
          {org.overage && (
            <AlertTriangle className="h-4 w-4 text-red-500" />
          )}
        </div>
      ),
    },
    {
      key: "plan",
      header: "Plan",
      render: (org) => (
        <Badge
          variant={org.planType === "ENTERPRISE" ? "primary" : org.planType === "GROWTH" ? "warning" : "default"}
          size="sm"
        >
          {org.planType}
        </Badge>
      ),
    },
    {
      key: "aiMinutes",
      header: "AI Minutes",
      render: (org) => <UsageCell used={org.aiMinutesUsed} limit={org.aiMinutesLimit} />,
    },
    {
      key: "whatsapp",
      header: "WhatsApp Messages",
      render: (org) => <UsageCell used={org.whatsappMessagesUsed} limit={org.whatsappMessagesLimit} />,
    },
    {
      key: "team",
      header: "Team Members",
      render: (org) => (
        <span className="text-sm text-gray-700">
          {org.teamMembersUsed} / {org.teamMembersLimit}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Usage Monitor</h1>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="rounded-lg bg-blue-50 p-2.5">
              <Phone className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-xs text-gray-500">Total AI Minutes Used</p>
              <p className="text-lg font-bold text-gray-900">
                {orgs.reduce((sum, o) => sum + o.aiMinutesUsed, 0).toLocaleString()}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="rounded-lg bg-green-50 p-2.5">
              <MessageCircle className="h-5 w-5 text-[#25D366]" />
            </div>
            <div>
              <p className="text-xs text-gray-500">Total WhatsApp Messages</p>
              <p className="text-lg font-bold text-gray-900">
                {orgs.reduce((sum, o) => sum + o.whatsappMessagesUsed, 0).toLocaleString()}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="rounded-lg bg-red-50 p-2.5">
              <AlertTriangle className="h-5 w-5 text-red-600" />
            </div>
            <div>
              <p className="text-xs text-gray-500">Overage Alerts</p>
              <p className="text-lg font-bold text-gray-900">
                {orgs.filter((o) => o.overage).length}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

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
          options={planOptions}
          className="w-36"
        />
        <Select
          value={overageFilter}
          onValueChange={setOverageFilter}
          options={overageOptions}
          className="w-36"
        />
      </div>

      <Table
        columns={columns}
        data={filteredOrgs}
        getId={(org) => org.id}
        isLoading={isLoading}
        emptyMessage="No organizations found"
      />

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={onPageChange}
        totalItems={totalItems}
        pageSize={pageSize}
      />
    </div>
  );
}
