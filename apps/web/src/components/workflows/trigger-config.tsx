"use client";

import * as React from "react";
import { Zap, MessageCircle, Phone, GitMerge, Clock } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

interface TriggerConfigProps {
  triggerType: string;
  config: Record<string, any>;
  onChange: (config: Record<string, any>) => void;
}

const sourceOptions = [
  { value: "all", label: "All Sources" },
  { value: "WEBSITE", label: "Website" },
  { value: "WHATSAPP", label: "WhatsApp" },
  { value: "INSTAGRAM", label: "Instagram" },
  { value: "FACEBOOK", label: "Facebook" },
  { value: "REFERRAL", label: "Referral" },
];

const stages = [
  { value: "NEW_LEAD", label: "New Lead" },
  { value: "HOT_LEAD", label: "Hot Lead" },
  { value: "INTERESTED", label: "Interested" },
  { value: "FOLLOW_UP", label: "Follow-up" },
  { value: "APPOINTMENT_BOOKED", label: "Appointment Booked" },
  { value: "CLOSED", label: "Closed" },
  { value: "LOST", label: "Lost" },
];

const callStatuses = [
  { value: "all", label: "Any Status" },
  { value: "COMPLETED", label: "Completed" },
  { value: "FAILED", label: "Failed" },
  { value: "NO_ANSWER", label: "No Answer" },
];

export function TriggerConfig({ triggerType, config, onChange }: TriggerConfigProps) {
  const update = (key: string, value: any) => {
    onChange({ ...config, [key]: value });
  };

  switch (triggerType) {
    case "NEW_LEAD":
      return (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm text-purple-700 bg-purple-50 rounded-lg p-3">
            <Zap className="h-4 w-4" />
            <span>This workflow runs when a new lead is created</span>
          </div>
          <Select
            label="Filter by Source"
            value={config.source || ""}
            onValueChange={(v) => update("source", v)}
            options={sourceOptions}
          />
        </div>
      );

    case "WHATSAPP_RECEIVED":
      return (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm text-green-700 bg-green-50 rounded-lg p-3">
            <MessageCircle className="h-4 w-4" />
            <span>This workflow runs when a WhatsApp message is received</span>
          </div>
          <Input
            label="Keyword Filter"
            placeholder="e.g., order, help"
            value={config.keyword || ""}
            onChange={(e) => update("keyword", e.target.value)}
          />
          <Input
            label="Contact Filter (phone)"
            placeholder="e.g., 9876543210"
            value={config.contactFilter || ""}
            onChange={(e) => update("contactFilter", e.target.value)}
          />
        </div>
      );

    case "CALL_COMPLETED":
      return (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm text-blue-700 bg-blue-50 rounded-lg p-3">
            <Phone className="h-4 w-4" />
            <span>This workflow runs when an AI call is completed</span>
          </div>
          <Select
            label="Call Status"
            value={config.callStatus || ""}
            onValueChange={(v) => update("callStatus", v)}
            options={callStatuses}
          />
          <Input
            label="Min Duration (seconds)"
            type="number"
            placeholder="30"
            value={config.minDuration || ""}
            onChange={(e) => update("minDuration", parseInt(e.target.value) || 0)}
          />
        </div>
      );

    case "LEAD_STAGE_CHANGED":
      return (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm text-orange-700 bg-orange-50 rounded-lg p-3">
            <GitMerge className="h-4 w-4" />
            <span>This workflow runs when a lead's stage changes</span>
          </div>
          <Select
            label="From Stage"
            value={config.fromStage || ""}
            onValueChange={(v) => update("fromStage", v)}
            options={[{ value: "all", label: "Any Stage" }, ...stages]}
          />
          <Select
            label="To Stage"
            value={config.toStage || ""}
            onValueChange={(v) => update("toStage", v)}
            options={[{ value: "all", label: "Any Stage" }, ...stages]}
          />
        </div>
      );

    case "SCHEDULED":
      return (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm text-teal-700 bg-teal-50 rounded-lg p-3">
            <Clock className="h-4 w-4" />
            <span>This workflow runs on a schedule</span>
          </div>
          <Input
            label="Cron Expression"
            placeholder="0 9 * * 1-5 (Weekdays at 9 AM)"
            value={config.cron || ""}
            onChange={(e) => update("cron", e.target.value)}
          />
          <div className="rounded-lg bg-gray-50 p-3 text-xs text-gray-500">
            <p className="font-medium text-gray-700 mb-1">Common Cron Examples:</p>
            <p>Every hour: <code className="bg-gray-200 px-1 rounded">0 * * * *</code></p>
            <p>Daily 9 AM: <code className="bg-gray-200 px-1 rounded">0 9 * * *</code></p>
            <p>Weekdays 9 AM: <code className="bg-gray-200 px-1 rounded">0 9 * * 1-5</code></p>
            <p>Every Monday: <code className="bg-gray-200 px-1 rounded">0 0 * * 1</code></p>
          </div>
        </div>
      );

    default:
      return (
        <div className="text-sm text-gray-500 p-4 text-center">
          Select a trigger type to configure
        </div>
      );
  }
}
