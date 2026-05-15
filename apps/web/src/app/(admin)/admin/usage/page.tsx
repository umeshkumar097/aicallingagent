"use client";

import * as React from "react";
import { Download, Filter } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getAnalytics } from "@/lib/api";
import { UsageMonitor } from "@/components/admin/usage-monitor";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { PageLoader } from "@/components/ui/loading";
import { toast } from "sonner";

const mockOrgs = [
  {
    id: "org_001", organizationName: "Tech Corp Solutions",
    aiMinutesUsed: 1200, aiMinutesLimit: 2000,
    whatsappMessagesUsed: 3200, whatsappMessagesLimit: 5000,
    teamMembersUsed: 5, teamMembersLimit: 10,
    planType: "GROWTH", overage: false,
  },
  {
    id: "org_002", organizationName: "Greenfield Realty",
    aiMinutesUsed: 9800, aiMinutesLimit: 10000,
    whatsappMessagesUsed: 48000, whatsappMessagesLimit: 50000,
    teamMembersUsed: 15, teamMembersLimit: 50,
    planType: "ENTERPRISE", overage: false,
  },
  {
    id: "org_003", organizationName: "Bharat Auto Parts",
    aiMinutesUsed: 500, aiMinutesLimit: 500,
    whatsappMessagesUsed: 1100, whatsappMessagesLimit: 1000,
    teamMembersUsed: 3, teamMembersLimit: 3,
    planType: "STARTER", overage: true,
  },
  {
    id: "org_004", organizationName: "HealthFirst Clinics",
    aiMinutesUsed: 800, aiMinutesLimit: 2000,
    whatsappMessagesUsed: 1500, whatsappMessagesLimit: 5000,
    teamMembersUsed: 4, teamMembersLimit: 10,
    planType: "GROWTH", overage: false,
  },
  {
    id: "org_005", organizationName: "EduPrime Academy",
    aiMinutesUsed: 200, aiMinutesLimit: 500,
    whatsappMessagesUsed: 400, whatsappMessagesLimit: 1000,
    teamMembersUsed: 2, teamMembersLimit: 3,
    planType: "STARTER", overage: false,
  },
  {
    id: "org_006", organizationName: "Swift Logistics",
    aiMinutesUsed: 10500, aiMinutesLimit: 10000,
    whatsappMessagesUsed: 52000, whatsappMessagesLimit: 50000,
    teamMembersUsed: 28, teamMembersLimit: 50,
    planType: "ENTERPRISE", overage: true,
  },
  {
    id: "org_007", organizationName: "FreshMart Retail",
    aiMinutesUsed: 1800, aiMinutesLimit: 2000,
    whatsappMessagesUsed: 4800, whatsappMessagesLimit: 5000,
    teamMembersUsed: 8, teamMembersLimit: 10,
    planType: "GROWTH", overage: false,
  },
];

const exportPeriodOptions = [
  { value: "this-month", label: "This Month" },
  { value: "last-month", label: "Last Month" },
  { value: "this-quarter", label: "This Quarter" },
  { value: "custom", label: "Custom Range" },
];

export default function UsagePage() {
  const [currentPage, setCurrentPage] = React.useState(1);
  const [exportPeriod, setExportPeriod] = React.useState("this-month");

  const handleExportReport = () => {
    toast.success(`Exporting usage report for ${exportPeriod}...`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Usage Monitor</h1>
          <p className="text-sm text-gray-500 mt-1">
            Track resource usage across all organizations
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select
            value={exportPeriod}
            onValueChange={setExportPeriod}
            options={exportPeriodOptions}
            className="w-36"
          />
          <Button variant="outline" size="sm" onClick={handleExportReport}>
            <Download className="h-4 w-4 mr-1" /> Export Report
          </Button>
        </div>
      </div>

      <UsageMonitor
        orgs={mockOrgs}
        currentPage={currentPage}
        totalPages={1}
        onPageChange={setCurrentPage}
        totalItems={mockOrgs.length}
        pageSize={20}
      />

      <Card>
        <CardHeader>
          <CardTitle>Overage Alerts Configuration</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-lg border border-gray-200 p-4">
              <p className="text-sm font-medium text-gray-900 mb-1">AI Minutes Threshold</p>
              <p className="text-2xl font-bold text-gray-900">80%</p>
              <p className="text-xs text-gray-500 mt-1">Alert when usage exceeds 80% of limit</p>
            </div>
            <div className="rounded-lg border border-gray-200 p-4">
              <p className="text-sm font-medium text-gray-900 mb-1">WhatsApp Messages Threshold</p>
              <p className="text-2xl font-bold text-gray-900">80%</p>
              <p className="text-xs text-gray-500 mt-1">Alert when usage exceeds 80% of limit</p>
            </div>
            <div className="rounded-lg border border-gray-200 p-4">
              <p className="text-sm font-medium text-gray-900 mb-1">Auto-block at</p>
              <p className="text-2xl font-bold text-gray-900">100%</p>
              <p className="text-xs text-gray-500 mt-1">Block service when limit is reached</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
