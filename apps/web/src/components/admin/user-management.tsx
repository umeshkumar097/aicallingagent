"use client";

import * as React from "react";
import { Search, ToggleLeft, ToggleRight, Shield, MoreHorizontal } from "lucide-react";
import { cn, formatDate, getStatusColor } from "@/lib/utils";
import { User } from "@/types";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Table, type Column } from "@/components/ui/table";
import { Pagination } from "@/components/ui/pagination";

const roleOptions = [
  { value: "all", label: "All Roles" },
  { value: "ADMIN", label: "Admin" },
  { value: "MANAGER", label: "Manager" },
  { value: "AGENT", label: "Agent" },
  { value: "SUPPORT", label: "Support" },
];

const roleBadgeVariants: Record<string, "primary" | "warning" | "default" | "info"> = {
  ADMIN: "primary",
  MANAGER: "warning",
  AGENT: "default",
  SUPPORT: "info",
};

interface UserManagementProps {
  users: User[];
  isLoading?: boolean;
  onToggleStatus: (userId: string, isActive: boolean) => void;
  onChangeRole: (userId: string, role: string) => void;
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  totalItems: number;
  pageSize: number;
}

export function UserManagement({
  users,
  isLoading,
  onToggleStatus,
  onChangeRole,
  currentPage,
  totalPages,
  onPageChange,
  totalItems,
  pageSize,
}: UserManagementProps) {
  const [search, setSearch] = React.useState("");
  const [roleFilter, setRoleFilter] = React.useState("");

  const filteredUsers = users.filter((u) => {
    if (roleFilter && u.role !== roleFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      if (!u.name?.toLowerCase().includes(q) && !u.email?.toLowerCase().includes(q) && !u.phone?.includes(q)) return false;
    }
    return true;
  });

  const columns: Column<User>[] = [
    {
      key: "name",
      header: "User",
      render: (user) => (
        <div className="flex items-center gap-3">
          <Avatar name={user.name} src={user.avatarUrl} size="sm" />
          <div>
            <p className="font-medium text-gray-900">{user.name || "Unnamed"}</p>
            <p className="text-xs text-gray-500">{user.email || user.phone}</p>
          </div>
        </div>
      ),
    },
    {
      key: "role",
      header: "Role",
      render: (user) => (
        <Badge variant={roleBadgeVariants[user.role] || "default"} size="sm">
          {user.role}
        </Badge>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (user) => (
        <div className="flex items-center gap-2">
          <div
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: getStatusColor(user.isActive ? "ACTIVE" : "INACTIVE") }}
          />
          <span className="text-sm text-gray-600">{user.isActive ? "Active" : "Inactive"}</span>
        </div>
      ),
    },
    {
      key: "organizationId",
      header: "Organization",
      render: (user) => (
        <span className="text-sm text-gray-600 font-mono">{user.organizationId.slice(0, 8)}...</span>
      ),
    },
    {
      key: "createdAt",
      header: "Joined",
      render: (user) => (
        <span className="text-sm text-gray-500">{formatDate(user.createdAt, "short")}</span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (user) => (
        <div className="flex items-center gap-1">
          <button
            onClick={() => onToggleStatus(user.id, !user.isActive)}
            className={cn(
              "rounded-lg p-1.5 transition-colors",
              user.isActive ? "text-green-600 hover:bg-green-50" : "text-gray-400 hover:bg-gray-100",
            )}
          >
            {user.isActive ? <ToggleRight className="h-5 w-5" /> : <ToggleLeft className="h-5 w-5" />}
          </button>
          <Select
            value={user.role}
            onValueChange={(v) => onChangeRole(user.id, v)}
            options={[
              { value: "ADMIN", label: "Admin" },
              { value: "MANAGER", label: "Manager" },
              { value: "AGENT", label: "Agent" },
              { value: "SUPPORT", label: "Support" },
            ]}
            className="w-28"
          />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Input
          placeholder="Search users..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-xs"
        />
        <Select
          value={roleFilter}
          onValueChange={setRoleFilter}
          options={roleOptions}
          className="w-36"
        />
      </div>

      <Table
        columns={columns}
        data={filteredUsers}
        getId={(user) => user.id}
        isLoading={isLoading}
        emptyMessage="No users found"
      />

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={onPageChange}
        totalItems={totalItems}
        pageSize={pageSize}
      />
    </div>
  );
}
