"use client";

import * as React from "react";
import {
  X,
  Phone,
  Mail,
  Building2,
  MapPin,
  Calendar,
  MessageCircle,
  Clock,
  UserCheck,
  ChevronDown,
  Star,
} from "lucide-react";
import { cn, formatDate, formatPhone, getStageColor, getStageLabel, getInitials } from "@/lib/utils";
import { Lead, Call, Conversation, Message } from "@/types";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";

const stages = [
  { value: "NEW_LEAD", label: "New Lead" },
  { value: "HOT_LEAD", label: "Hot Lead" },
  { value: "INTERESTED", label: "Interested" },
  { value: "FOLLOW_UP", label: "Follow-up" },
  { value: "APPOINTMENT_BOOKED", label: "Appointment Booked" },
  { value: "CLOSED", label: "Closed" },
  { value: "LOST", label: "Lost" },
];

interface LeadDetailPanelProps {
  lead: Lead;
  calls?: Call[];
  messages?: Message[];
  onClose: () => void;
  onStageChange?: (stage: string) => void;
  onAssign?: () => void;
}

export function LeadDetailPanel({
  lead,
  calls = [],
  messages = [],
  onClose,
  onStageChange,
  onAssign,
}: LeadDetailPanelProps) {
  const fullName = `${lead.firstName}${lead.lastName ? " " + lead.lastName : ""}`;

  return (
    <div className="fixed inset-y-0 right-0 z-50 flex w-full max-w-lg flex-col bg-white shadow-xl border-l border-gray-200">
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <Avatar name={fullName} size="lg" />
          <div>
            <h2 className="text-lg font-semibold text-gray-900">{fullName}</h2>
            <p className="text-xs text-gray-500">Lead ID: {lead.id.slice(0, 8)}</p>
          </div>
        </div>
        <button onClick={onClose} className="rounded-lg p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100">
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="p-6 space-y-6">
          <div className="flex items-center gap-2">
            <Select
              value={lead.stage}
              onValueChange={onStageChange}
              options={stages}
              className="flex-1"
            />
            <Button variant="outline" size="sm" onClick={onAssign}>
              <UserCheck className="h-4 w-4 mr-1" /> Assign
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <p className="text-xs text-gray-500">Phone</p>
              <a href={`tel:${lead.phone}`} className="flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700">
                <Phone className="h-3.5 w-3.5" /> {formatPhone(lead.phone)}
              </a>
            </div>
            {lead.email && (
              <div className="space-y-1">
                <p className="text-xs text-gray-500">Email</p>
                <a href={`mailto:${lead.email}`} className="flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700 truncate">
                  <Mail className="h-3.5 w-3.5 shrink-0" /> {lead.email}
                </a>
              </div>
            )}
            {lead.company && (
              <div className="space-y-1">
                <p className="text-xs text-gray-500">Company</p>
                <p className="flex items-center gap-1.5 text-sm text-gray-700">
                  <Building2 className="h-3.5 w-3.5 text-gray-400" /> {lead.company}
                </p>
              </div>
            )}
            <div className="space-y-1">
              <p className="text-xs text-gray-500">Score</p>
              <p className="flex items-center gap-1.5 text-sm font-medium text-gray-700">
                <Star className="h-3.5 w-3.5 text-yellow-500" /> {lead.score}/100
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-gray-500">Source</p>
              <Badge variant="info" size="sm">{lead.source}</Badge>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-gray-500">Created</p>
              <p className="flex items-center gap-1.5 text-sm text-gray-700">
                <Calendar className="h-3.5 w-3.5 text-gray-400" /> {formatDate(lead.createdAt, "long")}
              </p>
            </div>
          </div>

          {lead.city && (
            <div className="space-y-1">
              <p className="text-xs text-gray-500">Location</p>
              <p className="flex items-center gap-1.5 text-sm text-gray-700">
                <MapPin className="h-3.5 w-3.5 text-gray-400" /> {lead.city}{lead.state ? `, ${lead.state}` : ""}
              </p>
            </div>
          )}

          {lead.assignedTo && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Assigned To</p>
              <div className="flex items-center gap-2">
                <Avatar name={lead.assignedTo.name} src={lead.assignedTo.avatarUrl} size="sm" />
                <span className="text-sm text-gray-700">{lead.assignedTo.name || "Unassigned"}</span>
              </div>
            </div>
          )}

          {lead.tags && lead.tags.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Tags</p>
              <div className="flex flex-wrap gap-1.5">
                {lead.tags.map((tag) => (
                  <Badge key={tag} variant="default" size="sm">{tag}</Badge>
                ))}
              </div>
            </div>
          )}

          {lead.notes && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Notes</p>
              <p className="text-sm text-gray-700 bg-gray-50 rounded-lg p-3">{lead.notes}</p>
            </div>
          )}

          <div className="space-y-3">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Call History ({calls.length})</p>
            {calls.length === 0 ? (
              <p className="text-sm text-gray-400 italic">No calls yet</p>
            ) : (
              <div className="space-y-2">
                {calls.slice(0, 3).map((call) => (
                  <div key={call.id} className="flex items-center justify-between rounded-lg bg-gray-50 p-3">
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-gray-400" />
                      <div>
                        <p className="text-sm text-gray-700">{formatPhone(call.toNumber)}</p>
                        <p className="text-xs text-gray-500">{formatDate(call.createdAt, "relative")}</p>
                      </div>
                    </div>
                    <Badge
                      variant={
                        call.status === "COMPLETED" ? "success" :
                        call.status === "FAILED" ? "danger" : "warning"
                      }
                      size="sm"
                    >
                      {call.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-3">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">WhatsApp ({messages.length})</p>
            {messages.length === 0 ? (
              <p className="text-sm text-gray-400 italic">No messages yet</p>
            ) : (
              <div className="space-y-2">
                {messages.slice(0, 3).map((msg) => (
                  <div
                    key={msg.id}
                    className={cn(
                      "rounded-lg p-3 text-sm max-w-[85%]",
                      msg.direction === "OUTBOUND"
                        ? "bg-[#25D366] text-white ml-auto"
                        : "bg-gray-100 text-gray-700",
                    )}
                  >
                    <p>{msg.content}</p>
                    <p className={cn("text-[10px] mt-1", msg.direction === "OUTBOUND" ? "text-white/70" : "text-gray-400")}>
                      {formatDate(msg.createdAt, "relative")}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
