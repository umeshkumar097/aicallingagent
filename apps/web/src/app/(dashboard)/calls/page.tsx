"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { getCalls, getAnalytics, getLeads } from "@/lib/api";
import { useCallStore } from "@/store";
import { CallDashboard } from "@/components/calls/call-dashboard";
import { CallHistory } from "@/components/calls/call-history";
import { InitiateCallModal } from "@/components/calls/initiate-call-modal";
import { LiveCallView } from "@/components/calls/live-call-view";
import { OutboundCallPanel } from "@/components/calls/outbound-call-panel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageLoader } from "@/components/ui/loading";

export default function CallsPage() {
  const { isCallModalOpen, setCallModalOpen, activeCallId, setActiveCall } = useCallStore();
  const [isMuted, setIsMuted] = React.useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = React.useState(false);

  const { data: dashboardData, isLoading: dashboardLoading } = useQuery({
    queryKey: ["analytics", "calls"],
    queryFn: () => getAnalytics("calls"),
    select: (res) => res.data,
  });

  const { data: callsData, isLoading: callsLoading } = useQuery({
    queryKey: ["calls"],
    queryFn: () => getCalls(),
  });

  const { data: leadsData } = useQuery({
    queryKey: ["leads", "calls-modal"],
    queryFn: () => getLeads({ limit: 100 }),
    select: (res) => res?.data || [],
  });

  const calls = callsData?.data || [];
  const leads = leadsData || [];

  if (dashboardLoading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <CallDashboard
        totalCalls={dashboardData?.totalCalls || 0}
        completedCalls={dashboardData?.completedCalls || 0}
        avgDuration={dashboardData?.avgDuration || 0}
        conversionRate={dashboardData?.conversionRate || 0}
        dailyCallData={dashboardData?.dailyCalls || []}
        recentCalls={calls || []}
        isLoading={dashboardLoading}
      />

      {activeCallId && (
        <LiveCallView
          leadName="Test Lead"
          leadPhone="+91 98765 43210"
          callStatus="in-progress"
          duration={125}
          transcript={[
            { id: "1", speaker: "AI" as const, text: "Namaste! Main Aiclex AI se baat kar raha hoon.", timestamp: "0:00" },
            { id: "2", speaker: "CUSTOMER" as const, text: "Haan, bolo.", timestamp: "0:02" },
            { id: "3", speaker: "AI" as const, text: "Main aapke enquiry ke baare mein baat karna chahta hoon.", timestamp: "0:05" },
          ]}
          sentiment="positive"
          onEndCall={() => setActiveCall(null)}
          onToggleMute={() => setIsMuted(!isMuted)}
          isMuted={isMuted}
          onToggleSpeaker={() => setIsSpeakerOn(!isSpeakerOn)}
          isSpeakerOn={isSpeakerOn}
        />
      )}

      <OutboundCallPanel />

      <Tabs defaultValue="history">
        <TabsList>
          <TabsTrigger value="history">Call History</TabsTrigger>
          <TabsTrigger value="live">Live Monitor</TabsTrigger>
        </TabsList>

        <TabsContent value="history">
          <CallHistory
            calls={calls || []}
            isLoading={callsLoading}
          />
        </TabsContent>

        <TabsContent value="live">
          <div className="rounded-xl border border-gray-200 bg-white p-8 text-center">
            <p className="text-sm text-gray-500">
              {activeCallId ? "Live call is being monitored above" : "No active calls. Start a new AI call to see live monitoring here."}
            </p>
          </div>
        </TabsContent>
      </Tabs>

      <InitiateCallModal
        open={isCallModalOpen}
        onOpenChange={setCallModalOpen}
        leads={leads}
      />
    </div>
  );
}
