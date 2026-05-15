"use client";

import * as React from "react";
import { Plus, Megaphone, Calendar, TrendingUp, Users, Clock } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getCampaigns } from "@/lib/api";
import { Campaign } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatCard } from "@/components/shared/stat-card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageLoader } from "@/components/ui/loading";
import { CreateCampaignModal } from "@/components/campaigns/create-campaign-modal";
import { formatDate, getStatusColor } from "@/lib/utils";

const statusVariants: Record<string, "primary" | "success" | "warning" | "danger" | "default"> = {
  ACTIVE: "success",
  DRAFT: "default",
  SCHEDULED: "primary",
  PAUSED: "warning",
  COMPLETED: "primary",
  CANCELLED: "danger",
};

export default function CampaignsPage() {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = React.useState(false);

  const { data: campaigns, isLoading } = useQuery({
    queryKey: ["campaigns"],
    queryFn: () => getCampaigns(),
    select: (res) => res.data as Campaign[],
  });

  const stats = React.useMemo(() => {
    if (!campaigns) return { total: 0, active: 0, draft: 0, completed: 0 };
    return {
      total: campaigns.length,
      active: campaigns.filter((c) => c.status === "ACTIVE" || c.status === "RUNNING").length,
      draft: campaigns.filter((c) => c.status === "DRAFT").length,
      completed: campaigns.filter((c) => c.status === "COMPLETED").length,
    };
  }, [campaigns]);

  if (isLoading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Campaigns</h1>
          <p className="text-sm text-gray-500 mt-1">
            Create and manage your marketing campaigns
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4 mr-2" /> Create Campaign
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={<Megaphone className="h-5 w-5" />}
          label="Total Campaigns"
          value={stats.total}
        />
        <StatCard
          icon={<TrendingUp className="h-5 w-5" />}
          label="Active"
          value={stats.active}
          trend={{ value: 25, isUp: true }}
        />
        <StatCard
          icon={<Clock className="h-5 w-5" />}
          label="Drafts"
          value={stats.draft}
        />
        <StatCard
          icon={<Calendar className="h-5 w-5" />}
          label="Completed"
          value={stats.completed}
        />
      </div>

      {(!campaigns || campaigns.length === 0) ? (
        <EmptyState
          icon={<Megaphone className="h-12 w-12" />}
          title="No campaigns yet"
          description="Create your first campaign to start reaching out to leads"
          action={{ label: "Create Campaign", onClick: () => setModalOpen(true) }}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {campaigns.map((campaign) => {
            const statusColor = getStatusColor(campaign.status);
            return (
              <Card key={campaign.id} hover>
                <CardContent className="p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50">
                      <Megaphone className="h-5 w-5 text-blue-600" />
                    </div>
                    <Badge variant={statusVariants[campaign.status] || "default"} size="sm">
                      {campaign.status}
                    </Badge>
                  </div>
                  <h3 className="text-sm font-semibold text-gray-900 mb-1">{campaign.name}</h3>
                  <p className="text-xs text-gray-500 mb-3 capitalize">{campaign.type} Campaign</p>
                  <div className="flex items-center gap-3 text-xs text-gray-500">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatDate(campaign.createdAt, "short")}
                    </span>
                    {campaign.scheduledAt && (
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {formatDate(campaign.scheduledAt, "short")}
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <CreateCampaignModal open={modalOpen} onOpenChange={setModalOpen} />
    </div>
  );
}
