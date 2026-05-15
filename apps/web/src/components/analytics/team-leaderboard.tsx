"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

interface TeamMemberStats {
  userId: string;
  name: string;
  avatarUrl?: string;
  leads: number;
  calls: number;
  conversions: number;
  conversionRate: number;
}

interface TeamLeaderboardProps {
  members: TeamMemberStats[];
  className?: string;
}

const rankColors = ["#f59e0b", "#9ca3af", "#d97706"];

export function TeamLeaderboard({ members, className }: TeamLeaderboardProps) {
  const sorted = [...members].sort((a, b) => b.conversionRate - a.conversionRate);

  return (
    <div className={cn("rounded-xl border border-gray-200 bg-white shadow-sm", className)}>
      <div className="px-6 py-4 border-b border-gray-100">
        <h3 className="text-sm font-semibold text-gray-900">Team Leaderboard</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-100">
              <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 w-12">#</th>
              <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">Team Member</th>
              <th className="px-6 py-3 text-center text-xs font-semibold uppercase tracking-wider text-gray-500">Leads</th>
              <th className="px-6 py-3 text-center text-xs font-semibold uppercase tracking-wider text-gray-500">Calls</th>
              <th className="px-6 py-3 text-center text-xs font-semibold uppercase tracking-wider text-gray-500">Conversions</th>
              <th className="px-6 py-3 text-center text-xs font-semibold uppercase tracking-wider text-gray-500">Rate</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {sorted.map((member, index) => {
              const isTop3 = index < 3;
              return (
                <tr key={member.userId} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    {isTop3 ? (
                      <span
                        className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white"
                        style={{ backgroundColor: rankColors[index] }}
                      >
                        {index + 1}
                      </span>
                    ) : (
                      <span className="flex h-7 w-7 items-center justify-center text-sm text-gray-500">
                        {index + 1}
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <Avatar name={member.name} src={member.avatarUrl} size="sm" />
                      <span className="text-sm font-medium text-gray-900">{member.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center text-sm text-gray-700">{member.leads}</td>
                  <td className="px-6 py-4 text-center text-sm text-gray-700">{member.calls}</td>
                  <td className="px-6 py-4 text-center">
                    <span className="text-sm font-medium text-gray-900">{member.conversions}</span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <Badge
                      variant={
                        member.conversionRate >= 50 ? "success" :
                        member.conversionRate >= 25 ? "warning" : "default"
                      }
                      size="sm"
                    >
                      {member.conversionRate}%
                    </Badge>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
