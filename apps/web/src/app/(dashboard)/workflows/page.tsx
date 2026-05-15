"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getWorkflows, createWorkflow } from "@/lib/api";
import { Workflow } from "@/types";
import { WorkflowList } from "@/components/workflows/workflow-list";
import { Select } from "@/components/ui/select";
import { PageLoader } from "@/components/ui/loading";

export default function WorkflowsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [activeFilter, setActiveFilter] = React.useState("ALL");

  const { data: workflows, isLoading } = useQuery({
    queryKey: ["workflows"],
    queryFn: () => getWorkflows(),
    select: (res) => res.data as Workflow[],
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const { updateLead } = await import("@/lib/api");
      await (updateLead as any)(id, { isActive });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["workflows"] }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { deleteLead } = await import("@/lib/api");
      await (deleteLead as any)(id);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["workflows"] }),
  });

  const filteredWorkflows = React.useMemo(() => {
    if (!workflows) return [];
    if (activeFilter === "ALL") return workflows;
    return workflows.filter((w) =>
      activeFilter === "ACTIVE" ? w.isActive : !w.isActive,
    );
  }, [workflows, activeFilter]);

  if (isLoading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Workflows</h1>
          <p className="text-sm text-gray-500 mt-1">
            Automate your business processes
          </p>
        </div>
        <Select
          value={activeFilter}
          onValueChange={setActiveFilter}
          options={[
            { value: "ALL", label: "All Workflows" },
            { value: "ACTIVE", label: "Active" },
            { value: "INACTIVE", label: "Inactive" },
          ]}
          className="w-40"
        />
      </div>

      <WorkflowList
        workflows={filteredWorkflows || []}
        onToggleActive={(id, isActive) => toggleMutation.mutate({ id, isActive })}
        onEdit={(workflow) => router.push(`/workflows/builder?id=${workflow.id}`)}
        onDelete={(id) => deleteMutation.mutate(id)}
        onCreate={() => router.push("/workflows/builder")}
        onRun={(id) => toggleMutation.mutate({ id, isActive: true })}
      />
    </div>
  );
}
