"use client";

import * as React from "react";
import { Download, Copy, ChevronDown, Sparkles } from "lucide-react";
import { cn, formatDate } from "@/lib/utils";
import { Call } from "@/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

interface TranscriptSection {
  time: string;
  speaker: "AI" | "Customer";
  text: string;
}

interface CallTranscriptProps {
  call: Call;
  transcript: TranscriptSection[];
  className?: string;
}

export function CallTranscript({ call, transcript, className }: CallTranscriptProps) {
  const handleCopy = () => {
    const text = transcript.map((t) => `[${t.time}] ${t.speaker}: ${t.text}`).join("\n");
    navigator.clipboard.writeText(text);
    toast.success("Transcript copied to clipboard");
  };

  const handleDownload = () => {
    const text = `Call Transcript\n${"=".repeat(40)}\nDate: ${formatDate(call.createdAt, "long")}\nDuration: ${call.duration}s\n\n${transcript.map((t) => `[${t.time}] ${t.speaker}: ${t.text}`).join("\n")}`;
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `transcript-${call.id.slice(0, 8)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Transcript downloaded");
  };

  const keyMoments = transcript.filter((t) =>
    t.text.toLowerCase().includes("interested") ||
    t.text.toLowerCase().includes("price") ||
    t.text.toLowerCase().includes("meeting") ||
    t.text.toLowerCase().includes("demo") ||
    t.text.includes("?"),
  );

  return (
    <div className={cn("rounded-xl border border-gray-200 bg-white shadow-sm", className)}>
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-gray-900">Call Transcript</h3>
          <Badge variant="default" size="sm">{transcript.length} messages</Badge>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={handleCopy}>
            <Copy className="h-4 w-4 mr-1" /> Copy
          </Button>
          <Button variant="ghost" size="sm" onClick={handleDownload}>
            <Download className="h-4 w-4 mr-1" /> Download
          </Button>
        </div>
      </div>

      {call.aiSummary && (
        <div className="mx-6 mt-4 rounded-lg bg-blue-50 p-4">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="h-4 w-4 text-blue-600" />
            <span className="text-xs font-semibold text-blue-700 uppercase tracking-wider">AI Summary</span>
          </div>
          <p className="text-sm text-gray-700">{call.aiSummary}</p>
        </div>
      )}

      {keyMoments.length > 0 && (
        <details className="mx-6 mt-4">
          <summary className="flex cursor-pointer items-center gap-2 text-xs font-medium text-blue-600 hover:text-blue-700">
            <ChevronDown className="h-3.5 w-3.5" /> Key Moments ({keyMoments.length})
          </summary>
          <div className="mt-2 space-y-1">
            {keyMoments.slice(0, 5).map((m, i) => (
              <p key={i} className="text-xs text-gray-600 bg-yellow-50 rounded px-2 py-1">
                <span className="font-medium">[{m.time}]</span> {m.text}
              </p>
            ))}
          </div>
        </details>
      )}

      <div className="p-6 space-y-3 max-h-[500px] overflow-y-auto">
        {transcript.map((entry, i) => (
          <div
            key={i}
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
              )}
            >
              <div className="flex items-center gap-2 mb-0.5">
                <span className="text-[10px] font-semibold opacity-70">{entry.speaker}</span>
                <span className={cn(
                  "text-[10px]",
                  entry.speaker === "AI" ? "text-gray-400" : "text-blue-200",
                )}>
                  {entry.time}
                </span>
              </div>
              <p className="text-sm">{entry.text}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
