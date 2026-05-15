"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { getAgents } from "@/lib/api";
import { Agent } from "@/types";

interface ActionConfigProps {
  actionType: string;
  config: Record<string, any>;
  onChange: (config: Record<string, any>) => void;
}

const templateOptions = [
  { value: "welcome", label: "Welcome Message" },
  { value: "followup", label: "Follow-up" },
  { value: "offer", label: "Special Offer" },
  { value: "reminder", label: "Reminder" },
];

const languages = [
  { value: "hi", label: "Hindi" },
  { value: "en", label: "English" },
  { value: "hi-en", label: "Hinglish" },
  { value: "gu", label: "Gujarati" },
];

const priorities = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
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

const httpMethods = [
  { value: "GET", label: "GET" },
  { value: "POST", label: "POST" },
  { value: "PUT", label: "PUT" },
  { value: "PATCH", label: "PATCH" },
  { value: "DELETE", label: "DELETE" },
];

export function ActionConfig({ actionType, config, onChange }: ActionConfigProps) {
  const update = (key: string, value: any) => {
    onChange({ ...config, [key]: value });
  };

  const { data: agents = [] } = useQuery({
    queryKey: ["agents"],
    queryFn: () => getAgents(),
    select: (res) => (Array.isArray(res) ? res : res.data || []) as Agent[],
  });

  const agentOptions = [
    { value: "", label: "Default Agent (system)" },
    ...agents.filter((a) => a.isActive).map((a) => ({ value: a.id, label: a.name })),
  ];

  switch (actionType) {
    case "SEND_WHATSAPP":
      return (
        <div className="space-y-4">
          <Select
            label="Template"
            value={config.template || ""}
            onValueChange={(v) => update("template", v)}
            options={templateOptions}
          />
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-gray-700">Variable Mapping</label>
            <p className="text-xs text-gray-500 mb-2">Map template variables to lead fields</p>
            {["name", "company", "phone"].map((field) => (
              <div key={field} className="flex items-center gap-2">
                <code className="text-xs bg-gray-100 px-2 py-1 rounded">{`{{${field}}}`}</code>
                <span className="text-xs text-gray-400">→</span>
                <span className="text-xs text-gray-600 capitalize">{field}</span>
              </div>
            ))}
          </div>
        </div>
      );

    case "TRIGGER_AI_CALL":
      return (
        <div className="space-y-4">
          <Select
            label="AI Agent"
            value={config.agentId || ""}
            onValueChange={(v) => update("agentId", v)}
            options={agentOptions}
          />
          <Select
            label="Language"
            value={config.language || "hi-en"}
            onValueChange={(v) => update("language", v)}
            options={languages}
          />
        </div>
      );

    case "ASSIGN_TEAM_MEMBER":
      return (
        <div className="space-y-4">
          <Select
            label="Assignment Method"
            value={config.method || "specific"}
            onValueChange={(v) => update("method", v)}
            options={[
              { value: "specific", label: "Specific Member" },
              { value: "round-robin", label: "Round Robin" },
              { value: "least-busy", label: "Least Busy" },
            ]}
          />
          {config.method !== "specific" ? (
            <div className="rounded-lg bg-blue-50 p-3 text-sm text-blue-700">
              Member will be auto-assigned based on {config.method === "round-robin" ? "round-robin" : "workload"} distribution
            </div>
          ) : (
            <Input
              label="Member ID"
              placeholder="Enter member ID"
              value={config.memberId || ""}
              onChange={(e) => update("memberId", e.target.value)}
            />
          )}
        </div>
      );

    case "CREATE_TASK":
      return (
        <div className="space-y-4">
          <Input
            label="Task Title *"
            placeholder="Follow up with lead"
            value={config.title || ""}
            onChange={(e) => update("title", e.target.value)}
          />
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-gray-700">Description</label>
            <textarea
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows={3}
              placeholder="Task details..."
              value={config.description || ""}
              onChange={(e) => update("description", e.target.value)}
            />
          </div>
          <Select
            label="Priority"
            value={config.priority || "medium"}
            onValueChange={(v) => update("priority", v)}
            options={priorities}
          />
          <Input
            label="Due Date"
            type="date"
            value={config.dueDate || ""}
            onChange={(e) => update("dueDate", e.target.value)}
          />
        </div>
      );

    case "MOVE_LEAD_STAGE":
      return (
        <div className="space-y-4">
          <Select
            label="Target Stage *"
            value={config.targetStage || ""}
            onValueChange={(v) => update("targetStage", v)}
            options={stages}
          />
        </div>
      );

    case "ADD_LABEL":
      return (
        <div className="space-y-4">
          <Input
            label="Label Name *"
            placeholder="e.g., VIP, Hot, Priority"
            value={config.labelName || ""}
            onChange={(e) => update("labelName", e.target.value)}
          />
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-gray-700">Color</label>
            <div className="flex gap-2">
              {["#ef4444", "#f59e0b", "#22c55e", "#3b82f6", "#8b5cf6", "#ec4899"].map((color) => (
                <button
                  key={color}
                  onClick={() => update("color", color)}
                  className={`h-7 w-7 rounded-full border-2 ${config.color === color ? "border-gray-900 scale-110" : "border-transparent"}`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>
        </div>
      );

    case "WEBHOOK":
      return (
        <div className="space-y-4">
          <Input
            label="Webhook URL *"
            placeholder="https://your-app.com/webhook"
            value={config.url || ""}
            onChange={(e) => update("url", e.target.value)}
          />
          <Select
            label="Method"
            value={config.method || "POST"}
            onValueChange={(v) => update("method", v)}
            options={httpMethods}
          />
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-gray-700">Headers (JSON)</label>
            <textarea
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows={3}
              placeholder='{"Authorization": "Bearer token"}'
              value={config.headers || ""}
              onChange={(e) => update("headers", e.target.value)}
            />
          </div>
        </div>
      );

    default:
      return (
        <div className="text-sm text-gray-500 p-4 text-center">
          Select an action type to configure
        </div>
      );
  }
}
