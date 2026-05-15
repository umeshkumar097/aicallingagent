"use client";

import * as React from "react";
import { Search, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";

const stageOptions = [
  { value: "all", label: "All Stages" },
  { value: "NEW_LEAD", label: "New Lead" },
  { value: "HOT_LEAD", label: "Hot Lead" },
  { value: "INTERESTED", label: "Interested" },
  { value: "FOLLOW_UP", label: "Follow-up" },
  { value: "APPOINTMENT_BOOKED", label: "Appointment Booked" },
  { value: "CLOSED", label: "Closed" },
  { value: "LOST", label: "Lost" },
];

const sourceOptions = [
  { value: "all", label: "All Sources" },
  { value: "WEBSITE", label: "Website" },
  { value: "WHATSAPP", label: "WhatsApp" },
  { value: "INSTAGRAM", label: "Instagram" },
  { value: "FACEBOOK", label: "Facebook" },
  { value: "REFERRAL", label: "Referral" },
];

interface LeadFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  stage: string;
  onStageChange: (value: string) => void;
  source: string;
  onSourceChange: (value: string) => void;
  assignedTo: string;
  onAssignedToChange: (value: string) => void;
  dateFrom: string;
  onDateFromChange: (value: string) => void;
  dateTo: string;
  onDateToChange: (value: string) => void;
  onClear: () => void;
  teamMembers?: { value: string; label: string }[];
  className?: string;
}

export function LeadFilters({
  search,
  onSearchChange,
  stage,
  onStageChange,
  source,
  onSourceChange,
  assignedTo,
  onAssignedToChange,
  dateFrom,
  onDateFromChange,
  dateTo,
  onDateToChange,
  onClear,
  teamMembers = [],
  className,
}: LeadFiltersProps) {
  const hasFilters = stage !== "all" || source !== "all" || assignedTo !== "all" || dateFrom || dateTo || search;

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name, phone, email..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="h-10 w-full rounded-lg border border-gray-200 bg-white pl-10 pr-4 text-sm text-gray-900 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
        <Select
          value={stage}
          onValueChange={onStageChange}
          options={stageOptions}
          className="w-36"
        />
        <Select
          value={source}
          onValueChange={onSourceChange}
          options={sourceOptions}
          className="w-36"
        />
        {teamMembers.length > 0 && (
          <Select
            value={assignedTo}
            onValueChange={onAssignedToChange}
            options={[{ value: "all", label: "All Members" }, ...teamMembers]}
            className="w-40"
          />
        )}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <label className="block text-xs text-gray-500 mb-1">From</label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => onDateFromChange(e.target.value)}
            className="h-9 rounded-lg border border-gray-200 px-3 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">To</label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => onDateToChange(e.target.value)}
            className="h-9 rounded-lg border border-gray-200 px-3 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={onClear} className="mt-5">
            <RotateCcw className="h-4 w-4 mr-1" /> Clear Filters
          </Button>
        )}
      </div>
    </div>
  );
}
