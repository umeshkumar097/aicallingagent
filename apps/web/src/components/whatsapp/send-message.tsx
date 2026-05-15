"use client";

import * as React from "react";
import { Send, Paperclip, Smile, Image, FileText, Mic, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface Template {
  id: string;
  name: string;
  body: string;
}

interface SendMessageProps {
  onSend: (text: string) => void;
  onAttachFile?: (type: "image" | "document" | "audio") => void;
  templates?: Template[];
  placeholder?: string;
  className?: string;
}

export function SendMessage({
  onSend,
  onAttachFile,
  templates = [],
  placeholder = "Type a message...",
  className,
}: SendMessageProps) {
  const [text, setText] = React.useState("");
  const [showAttachments, setShowAttachments] = React.useState(false);
  const [showTemplates, setShowTemplates] = React.useState(false);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);

  const autoResize = () => {
    const ta = textareaRef.current;
    if (ta) {
      ta.style.height = "auto";
      ta.style.height = Math.min(ta.scrollHeight, 120) + "px";
    }
  };

  const handleSend = () => {
    if (!text.trim()) return;
    onSend(text.trim());
    setText("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const selectTemplate = (template: Template) => {
    setText(template.body);
    setShowTemplates(false);
    textareaRef.current?.focus();
  };

  return (
    <div className={cn("space-y-2", className)}>
      {showTemplates && templates.length > 0 && (
        <div className="rounded-xl border border-gray-200 bg-white shadow-lg p-2 max-h-40 overflow-y-auto">
          <div className="flex items-center justify-between px-2 py-1">
            <span className="text-xs font-medium text-gray-500">Quick Templates</span>
            <button onClick={() => setShowTemplates(false)}>
              <X className="h-3 w-3 text-gray-400" />
            </button>
          </div>
          {templates.map((t) => (
            <button
              key={t.id}
              onClick={() => selectTemplate(t)}
              className="w-full rounded-lg px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-50"
            >
              <span className="font-medium">{t.name}</span>
              <p className="text-xs text-gray-400 truncate">{t.body}</p>
            </button>
          ))}
        </div>
      )}

      <div className="flex items-end gap-2">
        <div className="relative">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setShowAttachments(!showAttachments)}
            className="shrink-0"
          >
            <Paperclip className="h-5 w-5 text-gray-400" />
          </Button>
          {showAttachments && (
            <div className="absolute bottom-full left-0 mb-2 rounded-xl border border-gray-200 bg-white shadow-lg p-2 flex gap-1">
              <button
                onClick={() => { onAttachFile?.("image"); setShowAttachments(false); }}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                title="Image"
              >
                <Image className="h-5 w-5" />
              </button>
              <button
                onClick={() => { onAttachFile?.("document"); setShowAttachments(false); }}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                title="Document"
              >
                <FileText className="h-5 w-5" />
              </button>
              <button
                onClick={() => { onAttachFile?.("audio"); setShowAttachments(false); }}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                title="Voice Note"
              >
                <Mic className="h-5 w-5" />
              </button>
            </div>
          )}
        </div>

        <div className="relative flex-1">
          <textarea
            ref={textareaRef}
            value={text}
            onChange={(e) => { setText(e.target.value); autoResize(); }}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            rows={1}
            className="w-full resize-none rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 pr-10 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            style={{ minHeight: "40px", maxHeight: "120px" }}
          />
        </div>

        <div className="flex gap-1">
          {templates.length > 0 && (
            <Button variant="ghost" size="icon" onClick={() => setShowTemplates(!showTemplates)} className="shrink-0">
              <Smile className="h-5 w-5 text-gray-400" />
            </Button>
          )}
          <Button
            variant="whatsapp"
            size="icon"
            onClick={handleSend}
            disabled={!text.trim()}
            className="shrink-0"
          >
            <Send className="h-5 w-5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
