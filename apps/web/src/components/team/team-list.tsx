"use client";

import * as React from "react";
import { Plus, Edit3, Trash2, MoreHorizontal, Mail, Phone } from "lucide-react";
import { cn, getStatusColor, formatPhone } from "@/lib/utils";
import { TeamMember } from "@/types";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

const roleLabels: Record<string, string> = {
  ADMIN: "Admin",
  MANAGER: "Manager",
  AGENT: "Agent",
  SUPPORT: "Support",
};

const roleBadgeVariants: Record<string, "primary" | "warning" | "default" | "info"> = {
  ADMIN: "primary",
  MANAGER: "warning",
  AGENT: "default",
  SUPPORT: "info",
};

interface TeamListProps {
  members: TeamMember[];
  onInvite: () => void;
  onEdit: (member: TeamMember) => void;
  onRemove: (id: string) => void;
  isLoading?: boolean;
}

export function TeamList({ members, onInvite, onEdit, onRemove, isLoading }: TeamListProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Team Members</h1>
        <Button onClick={onInvite}>
          <Plus className="h-4 w-4 mr-2" /> Invite Member
        </Button>
      </div>

      {members.length === 0 ? (
        <EmptyState
          icon={<Mail className="h-12 w-12" />}
          title="No team members yet"
          description="Invite your team members to collaborate"
          action={{ label: "Invite Member", onClick: onInvite }}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {members.map((member) => {
            const statusColor = getStatusColor(member.isActive ? "ACTIVE" : "INACTIVE");
            return (
              <Card key={member.id}>
                <CardContent className="p-5">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <Avatar name={member.name} src={member.avatarUrl} size="lg" />
                      <div>
                        <h3 className="text-sm font-semibold text-gray-900">
                          {member.name || "Unnamed User"}
                        </h3>
                        <Badge variant={roleBadgeVariants[member.role] || "default"} size="sm">
                          {roleLabels[member.role] || member.role}
                        </Badge>
                      </div>
                    </div>
                    <div
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: statusColor }}
                      title={member.isActive ? "Active" : "Inactive"}
                    />
                  </div>

                  <div className="space-y-2 text-sm">
                    {member.email && (
                      <div className="flex items-center gap-2 text-gray-600">
                        <Mail className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{member.email}</span>
                      </div>
                    )}
                    {member.phone && (
                      <div className="flex items-center gap-2 text-gray-600">
                        <Phone className="h-3.5 w-3.5 shrink-0" />
                        <span>{formatPhone(member.phone)}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1 mt-4 pt-3 border-t border-gray-100">
                    <Button variant="ghost" size="sm" onClick={() => onEdit(member)}>
                      <Edit3 className="h-3.5 w-3.5 mr-1" /> Edit
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => onRemove(member.id)}>
                      <Trash2 className="h-3.5 w-3.5 mr-1 text-red-500" /> Remove
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
