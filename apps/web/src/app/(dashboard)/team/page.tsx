"use client";

import * as React from "react";
import {
  Users,
  Activity,
  Phone,
  TrendingUp,
  Target,
  Clock,
  Search,
  Filter,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getTeam, getAnalytics } from "@/lib/api";
import { TeamMember, AnalyticsData } from "@/types";
import { cn, formatDate, formatCurrency } from "@/lib/utils";
import { TeamList } from "@/components/team/team-list";
import { InviteModal } from "@/components/team/invite-modal";
import { StatCard } from "@/components/shared/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { PageLoader } from "@/components/ui/loading";
import { toast } from "sonner";

const mockActivityLog = [
  { id: "1", user: "Rahul Sharma", action: "Converted lead", target: "Priya Patel", time: "2m ago", type: "conversion" },
  { id: "2", user: "Priya Singh", action: "Completed call", target: "Amit Kumar", time: "15m ago", type: "call" },
  { id: "3", user: "Amit Verma", action: "Added new lead", target: "Sneha Gupta", time: "1h ago", type: "lead" },
  { id: "4", user: "Neha Joshi", action: "Sent WhatsApp message", target: "Vikram Shah", time: "2h ago", type: "whatsapp" },
  { id: "5", user: "Rahul Sharma", action: "Updated lead stage", target: "Deepak Patel", time: "3h ago", type: "update" },
  { id: "6", user: "Priya Singh", action: "Scheduled follow-up", target: "Ananya Reddy", time: "4h ago", type: "followup" },
  { id: "7", user: "Amit Verma", action: "Closed deal", target: "Ravi Kumar", time: "5h ago", type: "conversion" },
];

export default function TeamPage() {
  const [inviteOpen, setInviteOpen] = React.useState(false);

  const { data: members, isLoading } = useQuery({
    queryKey: ["team"],
    queryFn: getTeam,
    select: (res) => res.data as TeamMember[],
  });

  const { data: analytics } = useQuery({
    queryKey: ["analytics", "dashboard"],
    queryFn: () => getAnalytics("dashboard"),
    select: (res) => res.data as AnalyticsData,
  });

  const teamMembers = members || [];
  const teamPerformance = analytics?.teamPerformance || [];

  const handleEdit = (member: TeamMember) => {
    toast.info(`Edit ${member.name || "member"}`);
  };

  const handleRemove = (id: string) => {
    toast.error("Remove member - coming soon");
  };

  const handleInviteSuccess = () => {
    toast.success("Invitation sent successfully");
  };

  const totalCalls = teamPerformance.reduce((s, m) => s + m.calls, 0);
  const totalConversions = teamPerformance.reduce((s, m) => s + m.conversions, 0);
  const totalLeads = teamPerformance.reduce((s, m) => s + m.leads, 0);
  const avgConversion = totalLeads > 0 ? Math.round((totalConversions / totalLeads) * 100) : 0;

  if (isLoading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Team</h1>
        <p className="text-sm text-gray-500 mt-1">
          Manage your team members and track performance
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={<Users className="h-5 w-5" />}
          label="Team Members"
          value={teamMembers.length}
          subtitle="Active members"
          trend={{ value: 2, isUp: true }}
        />
        <StatCard
          icon={<Phone className="h-5 w-5" />}
          label="Total Calls"
          value={totalCalls.toLocaleString()}
          subtitle="All time"
          trend={{ value: 15, isUp: true }}
        />
        <StatCard
          icon={<Target className="h-5 w-5" />}
          label="Conversion Rate"
          value={`${avgConversion}%`}
          subtitle="Team average"
          trend={{ value: 5, isUp: true }}
        />
        <StatCard
          icon={<TrendingUp className="h-5 w-5" />}
          label="Total Conversions"
          value={totalConversions}
          subtitle="Closed deals"
          trend={{ value: 20, isUp: true }}
        />
      </div>

      <TeamList
        members={teamMembers}
        onInvite={() => setInviteOpen(true)}
        onEdit={handleEdit}
        onRemove={handleRemove}
      />

      <InviteModal
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        onSuccess={handleInviteSuccess}
      />

      <Card>
        <CardHeader>
          <CardTitle>Activity Log</CardTitle>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm">
              <Filter className="h-4 w-4 mr-1" /> Filter
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="divide-y divide-gray-100">
            {mockActivityLog.map((log) => (
              <div key={log.id} className="flex items-center justify-between py-3">
                <div className="flex items-center gap-3">
                  <div className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-full",
                    log.type === "conversion" && "bg-green-50",
                    log.type === "call" && "bg-blue-50",
                    log.type === "lead" && "bg-purple-50",
                    log.type === "whatsapp" && "bg-green-50",
                    log.type === "update" && "bg-yellow-50",
                    log.type === "followup" && "bg-orange-50",
                  )}>
                    <Activity className={cn(
                      "h-4 w-4",
                      log.type === "conversion" && "text-green-600",
                      log.type === "call" && "text-blue-600",
                      log.type === "lead" && "text-purple-600",
                      log.type === "whatsapp" && "text-[#25D366]",
                      log.type === "update" && "text-yellow-600",
                      log.type === "followup" && "text-orange-600",
                    )} />
                  </div>
                  <div>
                    <p className="text-sm text-gray-900">
                      <span className="font-medium">{log.user}</span>{" "}
                      {log.action}{" "}
                      <span className="font-medium">{log.target}</span>
                    </p>
                    <p className="text-xs text-gray-500">{log.time}</p>
                  </div>
                </div>
                <Badge variant="default" size="sm">
                  {log.type}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
