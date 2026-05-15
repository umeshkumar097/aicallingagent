"use client";

import * as React from "react";
import { FileText, Headphones } from "lucide-react";
import { cn, formatDate } from "@/lib/utils";
import { Message } from "@/types";

interface MessageBubbleProps {
  message: Message;
  showSenderName?: boolean;
  className?: string;
}

export function MessageBubble({ message, showSenderName, className }: MessageBubbleProps) {
  const isSent = message.direction === "OUTBOUND";

  const renderContent = () => {
    switch (message.type) {
      case "text":
        return <p className="text-sm whitespace-pre-wrap">{message.content}</p>;

      case "image":
        return (
          <div className="space-y-1">
            {message.mediaUrl && (
              <img
                src={message.mediaUrl}
                alt="Shared image"
                className="max-w-full rounded-lg max-h-64 object-cover"
                loading="lazy"
              />
            )}
            {message.content && <p className="text-sm">{message.content}</p>}
          </div>
        );

      case "audio":
        return (
          <div className="space-y-1">
            <div className="flex items-center gap-2 rounded-lg bg-gray-100 p-2">
              <Headphones className="h-5 w-5 text-blue-600" />
              <span className="text-sm text-gray-600">Voice message</span>
            </div>
            {message.mediaUrl && (
              <audio controls className="w-full h-8">
                <source src={message.mediaUrl} />
              </audio>
            )}
          </div>
        );

      case "document":
        return (
          <a
            href={message.mediaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 rounded-lg border border-gray-200 p-3 hover:bg-gray-50 transition-colors"
          >
            <FileText className="h-8 w-8 text-blue-600" />
            <div>
              <p className="text-sm font-medium text-gray-900">{message.content || "Document"}</p>
              <p className="text-xs text-gray-500">Click to view</p>
            </div>
          </a>
        );

      default:
        return <p className="text-sm text-gray-500">Unsupported message type</p>;
    }
  };

  const statusIcon = () => {
    if (!isSent) return null;
    if (message.waMessageId) {
      return <span className="text-[10px] text-blue-500">✓✓</span>;
    }
    return <span className="text-[10px] text-gray-400">✓</span>;
  };

  return (
    <div className={cn("flex", isSent ? "justify-end" : "justify-start", className)}>
      <div className="max-w-[80%]">
        {showSenderName && !isSent && (
          <p className="mb-1 text-xs font-medium text-blue-600 px-1">
            {message.direction === "INBOUND" ? "Customer" : "You"}
          </p>
        )}
        <div
          className={cn(
            "rounded-2xl px-4 py-2.5 shadow-sm",
            isSent
              ? "bg-[#dcf8c6] text-gray-900 rounded-br-sm"
              : "bg-white text-gray-900 border border-gray-100 rounded-bl-sm",
          )}
        >
          {renderContent()}
          <div className={cn("flex items-center justify-end gap-1 mt-1")}>
            <span className={cn("text-[10px]", isSent ? "text-gray-500" : "text-gray-400")}>
              {formatDate(message.createdAt, "relative")}
            </span>
            {statusIcon()}
          </div>
        </div>
      </div>
    </div>
  );
}
