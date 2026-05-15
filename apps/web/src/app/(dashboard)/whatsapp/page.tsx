"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { WhatsAppInbox } from "@/components/whatsapp/whatsapp-inbox";
import { TemplateManager } from "@/components/whatsapp/template-manager";
import { WhatsAppAnalytics } from "@/components/whatsapp/whatsapp-analytics";
import { PageLoader } from "@/components/ui/loading";
import { getWhatsAppInbox, sendWhatsAppMessage } from "@/lib/api";
import type { Conversation, Message } from "@/types";

export default function WhatsAppPage() {
  const [selectedConversation, setSelectedConversation] = React.useState<Conversation | null>(null);
  const [messageInput, setMessageInput] = React.useState("");

  const { data: conversationsData, isLoading } = useQuery({
    queryKey: ["whatsapp-inbox"],
    queryFn: () => getWhatsAppInbox(),
    select: (res) => res.data as Conversation[] || [],
  });

  const conversations: Conversation[] = conversationsData || [];
  const messages: Message[] = selectedConversation?.messages || [];

  const handleSelectConversation = (conv: Conversation) => {
    setSelectedConversation(conv);
  };

  const handleSendMessage = async (text: string) => {
    if (!text.trim() || !selectedConversation) return;
    try {
      await sendWhatsAppMessage({
        conversationId: selectedConversation.id,
        content: text,
        type: "TEXT",
      });
      setMessageInput("");
    } catch (err) {
      console.error("Failed to send message", err);
    }
  };

  if (isLoading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">WhatsApp</h1>
        <p className="text-sm text-gray-500 mt-1">
          Manage your WhatsApp Business conversations, templates, and analytics
        </p>
      </div>

      <Tabs defaultValue="inbox">
        <TabsList>
          <TabsTrigger value="inbox">Inbox</TabsTrigger>
          <TabsTrigger value="templates">Templates</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        <TabsContent value="inbox" className="mt-0">
          <WhatsAppInbox
            conversations={conversations}
            selectedConversationId={selectedConversation?.id}
            onSelectConversation={handleSelectConversation}
            messages={messages}
            onSendMessage={handleSendMessage}
          />
        </TabsContent>

        <TabsContent value="templates">
          <TemplateManager />
        </TabsContent>

        <TabsContent value="analytics">
          <WhatsAppAnalytics />
        </TabsContent>
      </Tabs>
    </div>
  );
}
