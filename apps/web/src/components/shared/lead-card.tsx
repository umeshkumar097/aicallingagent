"use client";

import * as React from "react";
import { Building2, Phone, Globe, MessageCircle, Instagram, Facebook, Twitter } from "lucide-react";
import { cn, getStageColor, getStageLabel, formatPhone, truncate } from "@/lib/utils";
import { Lead } from "@/types";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

const sourceIcons: Record<string, React.ReactNode> = {
  WEBSITE: <Globe className="h-3.5 w-3.5" />,
  WHATSAPP: <MessageCircle className="h-3.5 w-3.5" />,
  INSTAGRAM: <Instagram className="h-3.5 w-3.5" />,
  FACEBOOK: <Facebook className="h-3.5 w-3.5" />,
  TWITTER: <Twitter className="h-3.5 w-3.5" />,
  REFERRAL: <Users className="h-3.5 w-3.5" />,
};

interface LeadCardProps {
  lead: Lead;
  onClick?: () => void;
  className?: string;
}

function Users({ className }: { className?: string }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" /></svg>;
}

export function LeadCard({ lead, onClick, className }: LeadCardProps) {
  const stageColor = getStageColor(lead.stage);
  const fullName = `${lead.firstName}${lead.lastName ? " " + lead.lastName : ""}`;

  return (
    <div
      onClick={onClick}
      className={cn(
        "rounded-xl border border-gray-200 bg-white p-4 shadow-sm hover:shadow-md transition-all cursor-pointer",
        className,
      )}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <Avatar name={fullName} size="md" />
          <div>
            <h4 className="text-sm font-semibold text-gray-900">{fullName}</h4>
            <div className="flex items-center gap-1 mt-0.5">
              <Phone className="h-3 w-3 text-gray-400" />
              <span className="text-xs text-gray-500">{formatPhone(lead.phone)}</span>
            </div>
          </div>
        </div>
        {lead.assignedTo && (
          <Avatar name={lead.assignedTo.name} src={lead.assignedTo.avatarUrl} size="sm" />
        )}
      </div>

      {lead.company && (
        <div className="flex items-center gap-1.5 mb-2">
          <Building2 className="h-3.5 w-3.5 text-gray-400" />
          <span className="text-xs text-gray-600">{lead.company}</span>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span
            className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium text-white"
            style={{ backgroundColor: stageColor }}
          >
            {getStageLabel(lead.stage)}
          </span>
          {sourceIcons[lead.source] && (
            <span className="text-gray-400">{sourceIcons[lead.source]}</span>
          )}
        </div>
        {lead.score > 0 && (
          <div className="flex items-center gap-1">
            <div className="h-1.5 w-12 rounded-full bg-gray-200 overflow-hidden">
              <div
                className="h-full rounded-full bg-blue-600"
                style={{ width: `${Math.min(lead.score, 100)}%` }}
              />
            </div>
            <span className="text-[10px] font-medium text-gray-500">{lead.score}</span>
          </div>
        )}
      </div>
    </div>
  );
}
