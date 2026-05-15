"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { WorkflowBuilder } from "@/components/workflows/workflow-builder";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function WorkflowBuilderPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const workflowId = searchParams.get("id");

  const handleSave = (nodes: any[]) => {
    toast.success("Workflow saved successfully");
    router.push("/workflows");
  };

  const handleTest = () => {
    toast.info("Testing workflow...");
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={() => router.push("/workflows")}>
          <ArrowLeft className="h-4 w-4 mr-1" /> Back to Workflows
        </Button>
        <div>
          <h1 className="text-xl font-bold text-gray-900">
            {workflowId ? "Edit Workflow" : "Create Workflow"}
          </h1>
          <p className="text-sm text-gray-500">
            Drag and drop triggers and actions to build your automation
          </p>
        </div>
      </div>

      <WorkflowBuilder
        onSave={handleSave}
        onTest={handleTest}
      />
    </div>
  );
}
