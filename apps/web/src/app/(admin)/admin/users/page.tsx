"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { getAdminUsers, updateUserRole } from "@/lib/api";
import { User } from "@/types";
import { UserManagement } from "@/components/admin/user-management";
import { PageLoader } from "@/components/ui/loading";
import { toast } from "sonner";

export default function AdminUsersPage() {
  const [currentPage, setCurrentPage] = React.useState(1);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["admin", "users", currentPage],
    queryFn: () => getAdminUsers({ page: currentPage, limit: 20 }),
    select: (res) => ({
      users: res.data as User[],
      totalPages: res.meta?.totalPages || 1,
      totalItems: res.meta?.total || 0,
    }),
  });

  const handleToggleStatus = async (userId: string, isActive: boolean) => {
    try {
      await updateUserRole(userId, "SUSPENDED");
      toast.success(isActive ? "User suspended" : "User activated");
      refetch();
    } catch {
      toast.error("Failed to update user status");
    }
  };

  const handleChangeRole = async (userId: string, role: string) => {
    try {
      await updateUserRole(userId, role);
      toast.success("User role updated");
      refetch();
    } catch {
      toast.error("Failed to update role");
    }
  };

  if (isLoading) return <PageLoader />;

  const users = data?.users || [];
  const pageSize = 20;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
        <p className="text-sm text-gray-500 mt-1">
          Manage all users across organizations
        </p>
      </div>

      <UserManagement
        users={users}
        isLoading={isLoading}
        onToggleStatus={handleToggleStatus}
        onChangeRole={handleChangeRole}
        currentPage={currentPage}
        totalPages={data?.totalPages || 1}
        onPageChange={setCurrentPage}
        totalItems={data?.totalItems || 0}
        pageSize={pageSize}
      />
    </div>
  );
}
