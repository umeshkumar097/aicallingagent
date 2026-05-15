"use client";

import * as React from "react";
import { Phone, PhoneIncoming, PhoneOutgoing, Play, Clock, Mic, Smile, Frown, Meh } from "lucide-react";
import { cn, formatDate, formatPhone, getStatusColor, truncate } from "@/lib/utils";
import { Call } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const sentimentIcons: Record<string, React.ReactNode> = {
  POSITIVE: <Smile className="h-3.5 w-3.5 text-green-500" />,
  NEUTRAL: <Meh className="h-3.5 w-3.5 text-yellow-500" />,
  NEGATIVE: <Frown className="h-3.5 w-3.5 text-red-500" />,
};

const sentimentColors: Record<string, "success" | "warning" | "danger"> = {
  POSITIVE: "success",
  NEUTRAL: "warning",
  NEGATIVE: "danger",
};

function formatDuration(seconds: number): string {
  if (!seconds) return "--:--";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

interface CallLogCardProps {
  call: Call;
  className?: string;
}

export function CallLogCard({ call, className }: CallLogCardProps) {
  const statusColor = getStatusColor(call.status);
  const isIncoming = call.direction === "INCOMING";

  return (
    <div className={cn("flex items-start gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm", className)}>
      <div
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
        style={{ backgroundColor: statusColor + "15" }}
      >
        {isIncoming ? (
          <PhoneIncoming className="h-4 w-4" style={{ color: statusColor }} />
        ) : (
          <PhoneOutgoing className="h-4 w-4" style={{ color: statusColor }} />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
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

        <div className="flex items-center gap-3 text-xs text-gray-500">
          <span className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {formatDuration(call.duration)}
          </span>
          <span>{formatDate(call.createdAt, "relative")}</span>
          {call.sentimentLabel && sentimentIcons[call.sentimentLabel] && (
            <span className="flex items-center gap-1">
              {sentimentIcons[call.sentimentLabel]}
            </span>
          )}
        </div>

        {call.aiSummary && (
          <p className="mt-2 text-xs text-gray-600 bg-gray-50 rounded-lg p-2">
            <Mic className="inline h-3 w-3 mr-1 text-blue-500" />
            {truncate(call.aiSummary, 120)}
          </p>
        )}
      </div>

      {call.recordingUrl && (
        <Button
          variant="ghost"
          size="icon"
          className="shrink-0"
          onClick={() => window.open(call.recordingUrl, "_blank")}
        >
          <Play className="h-4 w-4 text-blue-600" />
        </Button>
      )}
    </div>
  );
}
