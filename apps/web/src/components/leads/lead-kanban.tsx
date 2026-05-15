"use client";

import * as React from "react";
import { cn, getStageColor, getStageLabel } from "@/lib/utils";
import { Lead } from "@/types";
import { LeadCard } from "@/components/shared/lead-card";

const STAGES = ["NEW_LEAD", "HOT_LEAD", "INTERESTED", "FOLLOW_UP", "APPOINTMENT_BOOKED", "CLOSED", "LOST"];

interface LeadKanbanProps {
  leads: Lead[];
  onLeadClick?: (lead: Lead) => void;
  onLeadDrop?: (leadId: string, newStage: string) => void;
}

export function LeadKanban({ leads, onLeadClick, onLeadDrop }: LeadKanbanProps) {
  const [dragOverStage, setDragOverStage] = React.useState<string | null>(null);
  const [draggedLeadId, setDraggedLeadId] = React.useState<string | null>(null);

  const groupedLeads = React.useMemo(() => {
    const groups: Record<string, Lead[]> = {};
    STAGES.forEach((s) => { groups[s] = []; });
    leads.forEach((lead) => {
      if (groups[lead.stage]) {
        groups[lead.stage].push(lead);
      } else {
        groups["NEW_LEAD"].push(lead);
      }
    });
    return groups;
  }, [leads]);

  const handleDragStart = (e: React.DragEvent, leadId: string) => {
    setDraggedLeadId(leadId);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", leadId);
  };

  const handleDragOver = (e: React.DragEvent, stage: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDragOverStage(stage);
  };

  const handleDragLeave = () => {
    setDragOverStage(null);
  };

  const handleDrop = (e: React.DragEvent, stage: string) => {
    e.preventDefault();
    const leadId = e.dataTransfer.getData("text/plain");
    if (leadId && draggedLeadId && onLeadDrop) {
      onLeadDrop(leadId, stage);
    }
    setDragOverStage(null);
    setDraggedLeadId(null);
  };

  const handleDragEnd = () => {
    setDragOverStage(null);
    setDraggedLeadId(null);
  };

  return (
    <div className="flex gap-4 overflow-x-auto pb-4">
      {STAGES.map((stage) => {
        const stageLeads = groupedLeads[stage] || [];
        const stageColor = getStageColor(stage);
        return (
          <div
            key={stage}
            className="flex w-72 shrink-0 flex-col"
            onDragOver={(e) => handleDragOver(e, stage)}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, stage)}
          >
            <div
              className={cn(
                "mb-3 flex items-center justify-between rounded-lg px-4 py-2.5 transition-colors",
                dragOverStage === stage ? "ring-2 ring-blue-500 bg-blue-50" : "bg-gray-100",
              )}
            >
              <div className="flex items-center gap-2">
                <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: stageColor }} />
                <span className="text-sm font-semibold text-gray-700">{getStageLabel(stage)}</span>
              </div>
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-xs font-medium text-gray-500">
                {stageLeads.length}
              </span>
            </div>
            <div className="flex flex-col gap-3 min-h-[200px]">
              {stageLeads.map((lead) => (
                <div
                  key={lead.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, lead.id)}
                  onDragEnd={handleDragEnd}
                  className={cn(
                    "cursor-grab active:cursor-grabbing",
                    draggedLeadId === lead.id && "opacity-50",
                  )}
                >
                  <LeadCard
                    lead={lead}
                    onClick={() => onLeadClick?.(lead)}
                  />
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
