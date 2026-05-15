"use client";

import * as React from "react";
import { Plus, Play, Square, Edit3, Trash2, Clock, Zap, MessageCircle, Phone, GitMerge } from "lucide-react";
import { cn, formatDate, getStatusColor } from "@/lib/utils";
import { Workflow } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

const triggerIcons: Record<string, React.ReactNode> = {
  NEW_LEAD: <Zap className="h-4 w-4" />,
  WHATSAPP_RECEIVED: <MessageCircle className="h-4 w-4" />,
  CALL_COMPLETED: <Phone className="h-4 w-4" />,
  LEAD_STAGE_CHANGED: <GitMerge className="h-4 w-4" />,
  SCHEDULED: <Clock className="h-4 w-4" />,
};

const triggerLabels: Record<string, string> = {
  NEW_LEAD: "New Lead",
  WHATSAPP_RECEIVED: "WhatsApp Received",
  CALL_COMPLETED: "Call Completed",
  LEAD_STAGE_CHANGED: "Lead Stage Changed",
  SCHEDULED: "Scheduled",
};

interface WorkflowListProps {
  workflows: Workflow[];
  onToggleActive: (id: string, isActive: boolean) => void;
  onEdit: (workflow: Workflow) => void;
  onDelete: (id: string) => void;
  onCreate: () => void;
  onRun: (id: string) => void;
}

export function WorkflowList({
  workflows,
  onToggleActive,
  onEdit,
  onDelete,
  onCreate,
  onRun,
}: WorkflowListProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Workflows</h1>
        <Button onClick={onCreate}>
          <Plus className="h-4 w-4 mr-2" /> Create Workflow
        </Button>
      </div>

      {workflows.length === 0 ? (
        <EmptyState
          icon={<GitMerge className="h-12 w-12" />}
          title="No workflows yet"
          description="Create your first workflow to automate your business processes"
          action={{ label: "Create Workflow", onClick: onCreate }}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {workflows.map((workflow) => {
            const statusColor = getStatusColor(workflow.isActive ? "ACTIVE" : "INACTIVE");
            return (
              <Card key={workflow.id}>
                <CardContent className="p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div
                        className="flex h-8 w-8 items-center justify-center rounded-lg"
                        style={{ backgroundColor: statusColor + "15" }}
                      >
                        <div style={{ color: statusColor }}>
                          {triggerIcons[workflow.triggerType] || <Zap className="h-4 w-4" />}
                        </div>
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-gray-900">{workflow.name}</h3>
                        <Badge variant="primary" size="sm">
                          {triggerLabels[workflow.triggerType] || workflow.triggerType}
                        </Badge>
                      </div>
                    </div>
                    <label className="relative inline-flex cursor-pointer items-center">
                      <input
                        type="checkbox"
                        checked={workflow.isActive}
                        onChange={() => onToggleActive(workflow.id, !workflow.isActive)}
                        className="peer sr-only"
                      />
                      <div className={cn(
                        "h-5 w-9 rounded-full bg-gray-200 after:absolute after:left-[2px] after:top-[2px] after:h-4 after:w-4 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all peer-checked:bg-blue-600 peer-checked:after:translate-x-full peer-checked:after:border-white",
                      )} />
                    </label>
                  </div>

                  {workflow.description && (
                    <p className="text-xs text-gray-500 mb-3 line-clamp-2">{workflow.description}</p>
                  )}

                  <div className="flex items-center gap-3 text-xs text-gray-500 mb-3">
                    <span>{workflow.actions?.length || 0} actions</span>
                    <span>{workflow.executionCount || 0} executions</span>
                    {workflow.lastExecutedAt && (
                      <span>Last: {formatDate(workflow.lastExecutedAt, "relative")}</span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1 border-t border-gray-100 pt-3">
                    <Button variant="ghost" size="sm" onClick={() => onRun(workflow.id)}>
                      <Play className="h-3.5 w-3.5 mr-1 text-green-600" /> Run
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => onEdit(workflow)}>
                      <Edit3 className="h-3.5 w-3.5 mr-1" /> Edit
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => onDelete(workflow.id)}>
                      <Trash2 className="h-3.5 w-3.5 mr-1 text-red-500" /> Delete
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
