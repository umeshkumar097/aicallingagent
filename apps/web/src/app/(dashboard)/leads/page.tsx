"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, Upload, LayoutGrid, List, Download } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getLeads, updateLead } from "@/lib/api";
import { useLeadStore } from "@/store";
import { Lead } from "@/types";
import { LeadFilters } from "@/components/leads/lead-filters";
import { LeadKanban } from "@/components/leads/lead-kanban";
import { LeadTable } from "@/components/leads/lead-table";
import { LeadDetailPanel } from "@/components/shared/lead-detail-panel";
import { AddLeadModal } from "@/components/leads/add-lead-modal";
import { ImportCsvModal } from "@/components/leads/import-csv-modal";
import { Button } from "@/components/ui/button";
import { PageLoader } from "@/components/ui/loading";
import { cn } from "@/lib/utils";

export default function LeadsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { selectedLeadId, setSelectedLead, viewMode, setViewMode } = useLeadStore();

  const [search, setSearch] = React.useState("");
  const [stageFilter, setStageFilter] = React.useState("");
  const [sourceFilter, setSourceFilter] = React.useState("");
  const [assignedTo, setAssignedTo] = React.useState("");
  const [dateFrom, setDateFrom] = React.useState("");
  const [dateTo, setDateTo] = React.useState("");
  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);
  const [sortColumn, setSortColumn] = React.useState("createdAt");
  const [sortDirection, setSortDirection] = React.useState<"asc" | "desc">("desc");
  const [currentPage, setCurrentPage] = React.useState(1);
  const [addModalOpen, setAddModalOpen] = React.useState(false);
  const [importModalOpen, setImportModalOpen] = React.useState(false);
  const pageSize = 20;

  const { data: leadsData, isLoading } = useQuery({
    queryKey: ["leads", search, stageFilter, sourceFilter, assignedTo, dateFrom, dateTo, sortColumn, sortDirection, currentPage, pageSize],
    queryFn: () =>
      getLeads({
        search: search || undefined,
        stage: stageFilter || undefined,
        source: sourceFilter || undefined,
        assignedTo: assignedTo || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
        sortBy: sortColumn,
        sortOrder: sortDirection,
        page: currentPage,
        limit: pageSize,
      }),
  });

  const leads: Lead[] = leadsData?.data || [];
  const totalPages = leadsData?.meta?.totalPages || 1;
  const totalItems = leadsData?.meta?.total || 0;

  const selectedLead = leads.find((l) => l.id === selectedLeadId) || null;

  const updateStageMutation = useMutation({
    mutationFn: ({ id, stage }: { id: string; stage: string }) => updateLead(id, { stage }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["leads"] }),
  });

  const handleSort = (column: string) => {
    if (sortColumn === column) {
      setSortDirection((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortColumn(column);
      setSortDirection("desc");
    }
  };

  const handleLeadDrop = (leadId: string, newStage: string) => {
    updateStageMutation.mutate({ id: leadId, stage: newStage });
  };

  const clearFilters = () => {
    setSearch("");
    setStageFilter("");
    setSourceFilter("");
    setAssignedTo("");
    setDateFrom("");
    setDateTo("");
  };

  if (isLoading && leads.length === 0) return <PageLoader />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Leads</h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage and track your sales leads
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-gray-200 p-0.5 bg-gray-50">
            <button
              onClick={() => setViewMode("kanban")}
              className={cn(
                "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                viewMode === "kanban" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700",
              )}
            >
              <LayoutGrid className="h-4 w-4" /> Kanban
            </button>
            <button
              onClick={() => setViewMode("table")}
              className={cn(
                "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                viewMode === "table" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700",
              )}
            >
              <List className="h-4 w-4" /> Table
            </button>
          </div>
          <Button variant="outline" onClick={() => setImportModalOpen(true)}>
            <Upload className="h-4 w-4 mr-2" /> Import CSV
          </Button>
          <Button onClick={() => setAddModalOpen(true)}>
            <Plus className="h-4 w-4 mr-2" /> Add Lead
          </Button>
        </div>
      </div>

      {viewMode === "table" ? (
        <LeadTable
          leads={leads}
          isLoading={isLoading}
          selectedIds={selectedIds}
          onSelect={(id) =>
            setSelectedIds((prev) =>
              prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
            )
          }
          onSelectAll={() =>
            setSelectedIds(
              selectedIds.length === leads.length ? [] : leads.map((l) => l.id),
            )
          }
          onRowClick={(lead) => setSelectedLead(lead.id)}
          onDeleteSelected={() => {}}
          sortColumn={sortColumn}
          sortDirection={sortDirection}
          onSort={handleSort}
          searchQuery={search}
          onSearchChange={setSearch}
          stageFilter={stageFilter}
          onStageFilterChange={setStageFilter}
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          totalItems={totalItems}
          pageSize={pageSize}
        />
      ) : (
        <div>
          <LeadFilters
            search={search}
            onSearchChange={setSearch}
            stage={stageFilter}
            onStageChange={setStageFilter}
            source={sourceFilter}
            onSourceChange={setSourceFilter}
            assignedTo={assignedTo}
            onAssignedToChange={setAssignedTo}
            dateFrom={dateFrom}
            onDateFromChange={setDateFrom}
            dateTo={dateTo}
            onDateToChange={setDateTo}
            onClear={clearFilters}
          />
          <div className="mt-4">
            <LeadKanban
              leads={leads}
              onLeadClick={(lead) => setSelectedLead(lead.id)}
              onLeadDrop={handleLeadDrop}
            />
          </div>
        </div>
      )}

      {selectedLead && (
        <LeadDetailPanel
          lead={selectedLead}
          onClose={() => setSelectedLead(null)}
          onStageChange={(stage) => updateStageMutation.mutate({ id: selectedLead.id, stage })}
        />
      )}

      <AddLeadModal
        open={addModalOpen}
        onOpenChange={setAddModalOpen}
        onSuccess={() => queryClient.invalidateQueries({ queryKey: ["leads"] })}
      />
      <ImportCsvModal
        open={importModalOpen}
        onOpenChange={setImportModalOpen}
        onSuccess={() => queryClient.invalidateQueries({ queryKey: ["leads"] })}
      />
    </div>
  );
}
