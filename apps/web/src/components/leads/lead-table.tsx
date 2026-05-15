"use client";

import * as React from "react";
import { Trash2, Download, MoreHorizontal } from "lucide-react";
import { cn, formatDate, formatPhone, getStageColor, getStageLabel } from "@/lib/utils";
import { Lead } from "@/types";
import { Table, type Column } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

interface LeadTableProps {
  leads: Lead[];
  isLoading?: boolean;
  selectedIds: string[];
  onSelect: (id: string) => void;
  onSelectAll: () => void;
  onRowClick: (lead: Lead) => void;
  onDeleteSelected: () => void;
  sortColumn?: string;
  sortDirection?: "asc" | "desc";
  onSort?: (column: string) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  stageFilter?: string;
  onStageFilterChange?: (stage: string) => void;
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  totalItems: number;
  pageSize: number;
}

const stageOptions = [
  { value: "ALL", label: "All Stages" },
  { value: "NEW_LEAD", label: "New Lead" },
  { value: "HOT_LEAD", label: "Hot Lead" },
  { value: "INTERESTED", label: "Interested" },
  { value: "FOLLOW_UP", label: "Follow-up" },
  { value: "APPOINTMENT_BOOKED", label: "Appointment Booked" },
  { value: "CLOSED", label: "Closed" },
  { value: "LOST", label: "Lost" },
];

export function LeadTable({
  leads,
  isLoading,
  selectedIds,
  onSelect,
  onSelectAll,
  onRowClick,
  onDeleteSelected,
  sortColumn,
  sortDirection,
  onSort,
  searchQuery,
  onSearchChange,
  stageFilter,
  onStageFilterChange,
  currentPage,
  totalPages,
  onPageChange,
  totalItems,
  pageSize,
}: LeadTableProps) {
  const columns: Column<Lead>[] = [
    {
      key: "name",
      header: "Name",
      sortable: true,
      render: (lead) => {
        const fullName = `${lead.firstName}${lead.lastName ? " " + lead.lastName : ""}`;
        return (
          <div className="flex items-center gap-3">
            <Avatar name={fullName} size="sm" />
            <div>
              <p className="font-medium text-gray-900">{fullName}</p>
              <p className="text-xs text-gray-500">{formatPhone(lead.phone)}</p>
            </div>
          </div>
        );
      },
    },
    {
      key: "company",
      header: "Company",
      sortable: true,
      render: (lead) => (
        <span className="text-gray-700">{lead.company || "-"}</span>
      ),
    },
    {
      key: "stage",
      header: "Stage",
      sortable: true,
      render: (lead) => (
        <span
          className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium text-white"
          style={{ backgroundColor: getStageColor(lead.stage) }}
        >
          {getStageLabel(lead.stage)}
        </span>
      ),
    },
    {
      key: "score",
      header: "Score",
      sortable: true,
      render: (lead) => (
        <div className="flex items-center gap-2">
          <div className="h-1.5 w-16 rounded-full bg-gray-200 overflow-hidden">
            <div
              className="h-full rounded-full"
              style={{
                width: `${lead.score}%`,
                backgroundColor: lead.score >= 70 ? "#22c55e" : lead.score >= 40 ? "#f59e0b" : "#ef4444",
              }}
            />
          </div>
          <span className="text-xs font-medium text-gray-600">{lead.score}</span>
        </div>
      ),
    },
    {
      key: "assignedTo",
      header: "Assigned To",
      render: (lead) =>
        lead.assignedTo ? (
          <div className="flex items-center gap-2">
            <Avatar name={lead.assignedTo.name} src={lead.assignedTo.avatarUrl} size="sm" />
            <span className="text-sm text-gray-700">{lead.assignedTo.name}</span>
          </div>
        ) : (
          <span className="text-sm text-gray-400">Unassigned</span>
        ),
    },
    {
      key: "source",
      header: "Source",
      render: (lead) => (
        <Badge variant="info" size="sm">{lead.source}</Badge>
      ),
    },
    {
      key: "createdAt",
      header: "Created",
      sortable: true,
      render: (lead) => (
        <span className="text-sm text-gray-500">{formatDate(lead.createdAt, "short")}</span>
      ),
    },
  ];

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 items-center gap-3">
          <Input
            placeholder="Search leads..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="max-w-xs"
          />
          {onStageFilterChange && (
            <Select
              value={stageFilter || "ALL"}
              onValueChange={onStageFilterChange}
              options={stageOptions}
              className="w-40"
            />
          )}
        </div>
        {selectedIds.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-500">{selectedIds.length} selected</span>
            <Button variant="danger" size="sm" onClick={onDeleteSelected}>
              <Trash2 className="h-4 w-4 mr-1" /> Delete
            </Button>
          </div>
        )}
      </div>

      <Table
        columns={columns}
        data={leads}
        sortColumn={sortColumn}
        sortDirection={sortDirection}
        onSort={onSort}
        onRowClick={onRowClick}
        selectedIds={selectedIds}
        onSelect={onSelect}
        onSelectAll={onSelectAll}
        getId={(lead) => lead.id}
        isLoading={isLoading}
        emptyMessage="No leads found"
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
