"use client";

import * as React from "react";
import { CreditCard, ArrowUp, ArrowDown } from "lucide-react";
import { cn, formatDate, formatCurrency } from "@/lib/utils";
import { Subscription } from "@/types";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface CurrentPlanProps {
  subscription: Subscription;
  onUpgrade?: () => void;
  onDowngrade?: () => void;
  onCancel?: () => void;
  className?: string;
}

function UsageBar({ used, limit, label, color = "bg-blue-600" }: {
  used: number;
  limit: number;
  label: string;
  color?: string;
}) {
  const percentage = limit > 0 ? Math.min((used / limit) * 100, 100) : 0;
  const isOverLimit = used >= limit;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-sm">
        <span className="text-gray-600">{label}</span>
        <span className={cn("font-medium", isOverLimit ? "text-red-600" : "text-gray-900")}>
          {used?.toLocaleString()} / {limit?.toLocaleString()}
        </span>
      </div>
      <div className="h-2 w-full rounded-full bg-gray-200 overflow-hidden">
        <div
          className={cn("h-full rounded-full transition-all", isOverLimit ? "bg-red-500" : color)}
          style={{ width: `${Math.min(percentage, 100)}%` }}
        />
      </div>
    </div>
  );
}

export function CurrentPlan({
  subscription,
  onUpgrade,
  onDowngrade,
  onCancel,
  className,
}: CurrentPlanProps) {
  const planName = subscription.planType === "GROWTH" ? "Growth" : subscription.planType === "ENTERPRISE" ? "Enterprise" : "Starter";

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-blue-50 p-2.5">
            <CreditCard className="h-5 w-5 text-blue-600" />
          </div>
          <div>
            <CardTitle>{planName} Plan</CardTitle>
            <Badge
              variant={
                subscription.status === "ACTIVE" ? "success" :
                subscription.status === "PAST_DUE" ? "warning" : "default"
              }
              size="sm"
            >
              {subscription.status}
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-4">
          <UsageBar
            used={subscription.aiMinutesUsed}
            limit={subscription.aiMinutesLimit}
            label="AI Minutes"
          />
          <UsageBar
            used={subscription.whatsappMessagesUsed}
            limit={subscription.whatsappMessagesLimit}
            label="WhatsApp Messages"
            color="bg-[#25D366]"
          />
          <UsageBar
            used={subscription.teamMembersUsed}
            limit={subscription.teamMembersLimit}
            label="Team Members"
            color="bg-purple-500"
          />
        </div>

        {subscription.currentPeriodEnd && (
          <p className="text-sm text-gray-500">
            Renews on {formatDate(subscription.currentPeriodEnd, "long")}
          </p>
        )}

        <div className="flex flex-wrap gap-2 pt-2 border-t border-gray-100">
          {onUpgrade && (
            <Button variant="primary" size="sm" onClick={onUpgrade}>
              <ArrowUp className="h-4 w-4 mr-1" /> Upgrade
            </Button>
          )}
          {onDowngrade && (
            <Button variant="outline" size="sm" onClick={onDowngrade}>
              <ArrowDown className="h-4 w-4 mr-1" /> Downgrade
            </Button>
          )}
          {onCancel && (
            <Button variant="ghost" size="sm" onClick={onCancel} className="text-red-600 hover:text-red-700 hover:bg-red-50">
              Cancel Subscription
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
