"use client";

import * as React from "react";
import { Phone, PhoneOff, MicOff, Mic, Volume2, Loader2, Smile, Meh, Frown } from "lucide-react";
import { cn, formatPhone } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface TranscriptEntry {
  id: string;
  speaker: "AI" | "CUSTOMER";
  text: string;
  timestamp: string;
  highlighted?: boolean;
}

interface LiveCallViewProps {
  leadName: string;
  leadPhone: string;
  callStatus: "ringing" | "in-progress" | "completed" | "failed";
  duration: number;
  transcript: TranscriptEntry[];
  sentiment: "positive" | "neutral" | "negative";
  onEndCall: () => void;
  onToggleMute: () => void;
  isMuted: boolean;
  onToggleSpeaker: () => void;
  isSpeakerOn: boolean;
}

const sentimentConfig = {
  positive: { icon: Smile, color: "text-green-500", bg: "bg-green-50", label: "Positive" },
  neutral: { icon: Meh, color: "text-yellow-500", bg: "bg-yellow-50", label: "Neutral" },
  negative: { icon: Frown, color: "text-red-500", bg: "bg-red-50", label: "Negative" },
};

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

export function LiveCallView({
  leadName,
  leadPhone,
  callStatus,
  duration,
  transcript,
  sentiment,
  onEndCall,
  onToggleMute,
  isMuted,
  onToggleSpeaker,
  isSpeakerOn,
}: LiveCallViewProps) {
  const transcriptEndRef = React.useRef<HTMLDivElement>(null);
  const SentimentIcon = sentimentConfig[sentiment].icon;

  React.useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [transcript]);

  return (
    <div className="flex flex-col h-full rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <div className={cn(
            "flex h-3 w-3 rounded-full",
            callStatus === "ringing" && "bg-yellow-500 animate-pulse",
            callStatus === "in-progress" && "bg-green-500 animate-pulse",
            callStatus === "completed" && "bg-green-500",
            callStatus === "failed" && "bg-red-500",
          )} />
          <div>
            <h3 className="text-sm font-semibold text-gray-900">{leadName}</h3>
            <p className="text-xs text-gray-500">{formatPhone(leadPhone)}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-lg font-mono font-bold text-gray-900 tabular-nums">
            {formatDuration(duration)}
          </span>
          <div className={cn("flex items-center gap-1.5 rounded-full px-3 py-1", sentimentConfig[sentiment].bg)}>
            <SentimentIcon className={cn("h-4 w-4", sentimentConfig[sentiment].color)} />
            <span className="text-xs font-medium text-gray-600">{sentimentConfig[sentiment].label}</span>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {transcript.length === 0 && callStatus === "ringing" && (
          <div className="flex flex-col items-center justify-center h-full text-center space-y-3">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
            <p className="text-sm text-gray-500">Calling {leadName}...</p>
          </div>
        )}
        {transcript.map((entry) => (
          <div
            key={entry.id}
            className={cn(
              "flex gap-3",
              entry.speaker === "AI" ? "justify-start" : "justify-end",
            )}
          >
            <div
              className={cn(
                "max-w-[80%] rounded-2xl px-4 py-2.5",
                entry.speaker === "AI"
                  ? "bg-gray-100 text-gray-800"
                  : "bg-blue-600 text-white",
                entry.highlighted && "ring-2 ring-yellow-400",
              )}
            >
              <p className="text-xs font-semibold mb-0.5 opacity-70">
                {entry.speaker === "AI" ? "🤖 AI Assistant" : "👤 Customer"}
              </p>
              <p className="text-sm">{entry.text}</p>
              <p className={cn(
                "text-[10px] mt-1",
                entry.speaker === "AI" ? "text-gray-400" : "text-blue-200",
              )}>
                {entry.timestamp}
              </p>
            </div>
          </div>
        ))}
        <div ref={transcriptEndRef} />
      </div>

      <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 bg-gray-50">
        <div className="flex items-center gap-2">
          <Button
            variant={isMuted ? "primary" : "outline"}
            size="icon"
            onClick={onToggleMute}
          >
            {isMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </Button>
          <Button
            variant={isSpeakerOn ? "primary" : "outline"}
            size="icon"
            onClick={onToggleSpeaker}
          >
            <Volume2 className="h-4 w-4" />
          </Button>
        </div>
        <Button variant="danger" onClick={onEndCall}>
          <PhoneOff className="h-4 w-4 mr-2" /> End Call
        </Button>
      </div>
    </div>
  );
}
