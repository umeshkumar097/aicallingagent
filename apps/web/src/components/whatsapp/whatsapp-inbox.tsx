"use client";

import * as React from "react";
import { Search, Phone, MoreVertical, Paperclip, Smile, Send, Image, FileText, Mic } from "lucide-react";
import { cn, formatDate, getInitials, getStatusColor } from "@/lib/utils";
import { Conversation, Message } from "@/types";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";

interface WhatsAppInboxProps {
  conversations: Conversation[];
  selectedConversationId?: string;
  onSelectConversation: (conv: Conversation) => void;
  messages: Message[];
  onSendMessage: (text: string) => void;
  isLoading?: boolean;
}

function MessageBubble({ message }: { message: Message }) {
  const isSent = message.direction === "OUTBOUND";
  return (
    <div className={cn("flex", isSent ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[80%] rounded-2xl px-4 py-2.5 shadow-sm",
          isSent ? "bg-[#dcf8c6] text-gray-900" : "bg-white text-gray-900 border border-gray-100",
        )}
      >
        {message.type === "text" && (
          <p className="text-sm whitespace-pre-wrap">{message.content}</p>
        )}
        {message.type === "image" && message.mediaUrl && (
          <div className="space-y-1">
            <img src={message.mediaUrl} alt="Image" className="max-w-full rounded-lg" />
            {message.content && <p className="text-sm mt-1">{message.content}</p>}
          </div>
        )}
        {message.type === "audio" && message.mediaUrl && (
          <audio controls className="w-full h-8 mt-1">
            <source src={message.mediaUrl} />
          </audio>
        )}
        {message.type === "document" && message.mediaUrl && (
          <a
            href={message.mediaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 text-sm text-blue-600 hover:underline"
          >
            <FileText className="h-4 w-4" />
            {message.content || "View Document"}
          </a>
        )}
        <p className={cn("text-[10px] mt-1", isSent ? "text-gray-500" : "text-gray-400")}>
          {formatDate(message.createdAt, "relative")}
          {isSent && (
            <span className="ml-1">
              {message.waMessageId ? "✓✓" : "✓"}
            </span>
          )}
        </p>
      </div>
    </div>
  );
}

export function WhatsAppInbox({
  conversations,
  selectedConversationId,
  onSelectConversation,
  messages,
  onSendMessage,
  isLoading,
}: WhatsAppInboxProps) {
  const [searchQuery, setSearchQuery] = React.useState("");
  const [messageText, setMessageText] = React.useState("");
  const messagesEndRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const filteredConversations = conversations.filter((conv) =>
    conv.lead?.firstName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    conv.lead?.phone?.includes(searchQuery),
  );

  const handleSend = () => {
    if (!messageText.trim()) return;
    onSendMessage(messageText.trim());
    setMessageText("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const selectedConv = conversations.find((c) => c.id === selectedConversationId);

  return (
    <div className="flex h-[calc(100vh-12rem)] rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
      <div className="flex w-full max-w-sm flex-col border-r border-gray-200 lg:w-80">
        <div className="p-3 border-b border-gray-100">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-10 w-full rounded-lg border border-gray-200 bg-gray-50 pl-10 pr-4 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          {filteredConversations.length === 0 ? (
            <div className="p-6 text-center">
              <p className="text-sm text-gray-400">No conversations</p>
            </div>
          ) : (
            filteredConversations.map((conv) => {
              const isSelected = conv.id === selectedConversationId;
              const lastName = conv.lead?.lastName || "";
              const fullName = `${conv.lead?.firstName || "Unknown"}${lastName ? " " + lastName : ""}`;
              const lastMsg = conv.messages?.[conv.messages.length - 1];
              const lastMsgContent =
                lastMsg?.type === "image"
                  ? "📷 Image"
                  : lastMsg?.type === "audio"
                    ? "🎵 Audio"
                    : lastMsg?.type === "document"
                      ? "📄 Document"
                      : lastMsg?.content || "No messages yet";

              return (
                <button
                  key={conv.id}
                  onClick={() => onSelectConversation(conv)}
                  className={cn(
                    "flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors",
                    isSelected ? "bg-blue-50" : "hover:bg-gray-50",
                  )}
                >
                  <Avatar name={fullName} size="md" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-gray-900 truncate">{fullName}</span>
                      <span className="text-xs text-gray-400 shrink-0">
                        {conv.lastMessageAt ? formatDate(conv.lastMessageAt, "relative") : ""}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 truncate mt-0.5">{lastMsgContent}</p>
                  </div>
                  {conv.unread > 0 && (
                    <Badge variant="primary" size="sm" className="shrink-0">{conv.unread}</Badge>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col">
        {selectedConv ? (
          <>
            <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100 bg-gray-50">
              <div className="flex items-center gap-3">
                <Avatar
                  name={`${selectedConv.lead?.firstName || ""} ${selectedConv.lead?.lastName || ""}`}
                  size="md"
                />
                <div>
                  <p className="text-sm font-semibold text-gray-900">
                    {selectedConv.lead?.firstName} {selectedConv.lead?.lastName}
                  </p>
                  <p className="text-xs text-gray-500">
                    {selectedConv.lead?.phone ? `+91 ${selectedConv.lead.phone}` : ""}
                  </p>
                </div>
              </div>
              <Button variant="ghost" size="icon">
                <MoreVertical className="h-5 w-5" />
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50/50">
              {messages.length === 0 ? (
                <div className="flex items-center justify-center h-full">
                  <p className="text-sm text-gray-400">No messages yet. Start the conversation!</p>
                </div>
              ) : (
                messages.map((msg) => <MessageBubble key={msg.id} message={msg} />)
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="flex items-end gap-2 border-t border-gray-100 p-3">
              <Button variant="ghost" size="icon" className="shrink-0">
                <Paperclip className="h-5 w-5 text-gray-400" />
              </Button>
              <Button variant="ghost" size="icon" className="shrink-0">
                <Smile className="h-5 w-5 text-gray-400" />
              </Button>
              <div className="relative flex-1">
                <textarea
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Type a message..."
                  rows={1}
                  className="w-full resize-none rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  style={{ minHeight: "40px", maxHeight: "120px" }}
                />
              </div>
              <Button
                variant="whatsapp"
                size="icon"
                onClick={handleSend}
                disabled={!messageText.trim()}
                className="shrink-0"
              >
                <Send className="h-5 w-5" />
              </Button>
            </div>
          </>
        ) : (
          <div className="flex items-center justify-center flex-1 bg-gray-50/50">
            <EmptyState
              icon={<Phone className="h-12 w-12" />}
              title="Select a conversation"
              description="Choose a conversation from the left panel to start chatting"
            />
          </div>
        )}
      </div>
    </div>
  );
}
