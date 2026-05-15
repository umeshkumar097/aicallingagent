"use client";

import * as React from "react";
import { Check, X as XIcon } from "lucide-react";
import { cn, formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface PlanFeature {
  text: string;
  included: boolean;
}

interface PlanCardProps {
  name: string;
  price: number;
  period?: string;
  description: string;
  features: PlanFeature[];
  isPopular?: boolean;
  isCurrent?: boolean;
  ctaLabel?: string;
  onCTA?: () => void;
  className?: string;
}

export function PlanCard({
  name,
  price,
  period = "/month",
  description,
  features,
  isPopular,
  isCurrent,
  ctaLabel = "Get Started",
  onCTA,
  className,
}: PlanCardProps) {
  return (
    <div
      className={cn(
        "relative rounded-2xl border bg-white p-8 shadow-sm transition-all",
        isPopular && "border-blue-500 shadow-lg ring-1 ring-blue-500 scale-105",
        className,
      )}
    >
      {isPopular && (
        <Badge variant="primary" size="md" className="absolute -top-3 left-1/2 -translate-x-1/2">
          Most Popular
        </Badge>
      )}
      <div className="text-center mb-6">
        <h3 className="text-lg font-semibold text-gray-900">{name}</h3>
        <p className="text-sm text-gray-500 mt-1">{description}</p>
        <div className="mt-4">
          <span className="text-4xl font-bold text-gray-900">{formatCurrency(price)}</span>
          <span className="text-sm text-gray-500 ml-1">{period}</span>
        </div>
        <p className="text-xs text-gray-400 mt-1">+18% GST applicable</p>
      </div>

      <ul className="space-y-3 mb-8">
        {features.map((feature, i) => (
          <li key={i} className="flex items-start gap-3">
            {feature.included ? (
              <Check className="h-5 w-5 shrink-0 text-green-500 mt-0.5" />
            ) : (
              <XIcon className="h-5 w-5 shrink-0 text-gray-300 mt-0.5" />
            )}
            <span className={cn("text-sm", feature.included ? "text-gray-700" : "text-gray-400")}>
              {feature.text}
            </span>
          </li>
        ))}
      </ul>

      <Button
        className="w-full"
        variant={isPopular ? "primary" : "outline"}
        size="lg"
        onClick={onCTA}
        disabled={isCurrent}
      >
        {isCurrent ? "Current Plan" : ctaLabel}
      </Button>
    </div>
  );
}
