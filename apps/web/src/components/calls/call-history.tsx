"use client";

import * as React from "react";
import { ChevronDown, ChevronRight, Phone, PhoneIncoming, PhoneOutgoing, Clock } from "lucide-react";
import { cn, formatDate, formatPhone, getStatusColor, truncate } from "@/lib/utils";
import { Call } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

const statusOptions = [
  { value: "all", label: "All Status" },
  { value: "COMPLETED", label: "Completed" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "RINGING", label: "Ringing" },
  { value: "FAILED", label: "Failed" },
  { value: "BUSY", label: "Busy" },
  { value: "NO_ANSWER", label: "No Answer" },
];

const directionOptions = [
  { value: "all", label: "All Directions" },
  { value: "inbound", label: "Inbound" },
  { value: "outbound", label: "Outbound" },
];

function formatDuration(seconds: number): string {
  if (!seconds) return "--:--";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

interface CallHistoryProps {
  calls: Call[];
  isLoading?: boolean;
}

export function CallHistory({ calls, isLoading }: CallHistoryProps) {
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [directionFilter, setDirectionFilter] = React.useState("all");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [dateFrom, setDateFrom] = React.useState("");
  const [dateTo, setDateTo] = React.useState("");
  const [expandedId, setExpandedId] = React.useState<string | null>(null);

  const filteredCalls = calls.filter((call) => {
    if (statusFilter !== "all" && call.status !== statusFilter) return false;
    if (directionFilter !== "all" && call.direction !== directionFilter) return false;
    if (searchQuery && !call.toNumber.includes(searchQuery) && !call.fromNumber.includes(searchQuery)) return false;
    if (dateFrom && new Date(call.createdAt) < new Date(dateFrom)) return false;
    if (dateTo && new Date(call.createdAt) > new Date(dateTo + "T23:59:59")) return false;
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Select
          value={statusFilter}
          onValueChange={setStatusFilter}
          options={statusOptions}
          className="w-36"
        />
        <Select
          value={directionFilter}
          onValueChange={setDirectionFilter}
          options={directionOptions}
          className="w-40"
        />
        <Input
          placeholder="Search by phone..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="max-w-xs"
        />
        <div>
          <label className="block text-xs text-gray-500 mb-1">From</label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="h-9 rounded-lg border border-gray-200 px-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">To</label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="h-9 rounded-lg border border-gray-200 px-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
      </div>

      <div className="space-y-2">
        {isLoading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl bg-gray-100" />
          ))
        ) : filteredCalls.length === 0 ? (
          <EmptyState
            icon={<Phone className="h-8 w-8" />}
            title="No calls found"
            description="No call history matches your filters"
          />
        ) : (
          filteredCalls.map((call) => {
            const statusColor = getStatusColor(call.status);
            const isExpanded = expandedId === call.id;
            return (
              <div key={call.id} className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
                <button
                  onClick={() => setExpandedId(isExpanded ? null : call.id)}
                  className="flex w-full items-center gap-4 px-5 py-3.5 text-left hover:bg-gray-50 transition-colors"
                >
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                    style={{ backgroundColor: statusColor + "15" }}
                  >
                    {call.direction === "INCOMING" || call.direction === "inbound" ? (
                      <PhoneIncoming className="h-4 w-4" style={{ color: statusColor }} />
                    ) : (
                      <PhoneOutgoing className="h-4 w-4" style={{ color: statusColor }} />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-gray-900">
                        {formatPhone(call.toNumber)}
                      </span>
                      <Badge
                        variant={
                          call.status === "COMPLETED" ? "success" :
                          call.status === "FAILED" ? "danger" :
                          call.status === "RINGING" ? "warning" : "default"
                        }
                        size="sm"
                      >
                        {call.status}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3 mt-0.5">
                      <span className="flex items-center gap-1 text-xs text-gray-500">
                        <Clock className="h-3 w-3" />
                        {formatDuration(call.duration)}
                      </span>
                      <span className="text-xs text-gray-500">
                        {formatDate(call.createdAt, "relative")}
                      </span>
                    </div>
                  </div>
                  {isExpanded ? (
                    <ChevronDown className="h-4 w-4 text-gray-400" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-gray-400" />
                  )}
                </button>
                {isExpanded && (
                  <div className="px-5 py-4 border-t border-gray-100 bg-gray-50 space-y-3">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-xs text-gray-500">From</span>
                        <p className="font-medium text-gray-900">{formatPhone(call.fromNumber)}</p>
                      </div>
                      <div>
                        <span className="text-xs text-gray-500">To</span>
                        <p className="font-medium text-gray-900">{formatPhone(call.toNumber)}</p>
                      </div>
                      <div>
                        <span className="text-xs text-gray-500">Started</span>
                        <p className="text-gray-700">{call.startedAt ? formatDate(call.startedAt, "long") : "-"}</p>
                      </div>
                      <div>
                        <span className="text-xs text-gray-500">Duration</span>
                        <p className="text-gray-700">{formatDuration(call.duration)}</p>
                      </div>
                    </div>
                    {call.aiSummary && (
                      <div>
                        <span className="text-xs font-medium text-gray-500">AI Summary</span>
                        <p className="mt-1 text-sm text-gray-700 bg-white rounded-lg p-3 border border-gray-100">
                          {call.aiSummary}
                        </p>
                      </div>
                    )}
                    {call.recordingUrl && (
                      <audio controls className="w-full h-8">
                        <source src={call.recordingUrl} type="audio/mpeg" />
                      </audio>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
