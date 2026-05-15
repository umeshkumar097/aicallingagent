"use client";

import * as React from "react";
import { Megaphone } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createCampaign, getLeads } from "@/lib/api";
import { Lead } from "@/types";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

const campaignTypes = [
  { value: "AI_CALL", label: "AI Call Campaign" },
  { value: "WHATSAPP", label: "WhatsApp Campaign" },
  { value: "EMAIL", label: "Email Campaign" },
];

const languages = [
  { value: "hinglish", label: "Hinglish" },
  { value: "hi", label: "Hindi" },
  { value: "en", label: "English" },
  { value: "gu", label: "Gujarati" },
  { value: "bn", label: "Bengali" },
  { value: "mr", label: "Marathi" },
];

interface CreateCampaignModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateCampaignModal({ open, onOpenChange }: CreateCampaignModalProps) {
  const queryClient = useQueryClient();
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [type, setType] = React.useState("AI_CALL");
  const [language, setLanguage] = React.useState("hinglish");
  const [scheduledAt, setScheduledAt] = React.useState("");
  const [selectedLeadIds, setSelectedLeadIds] = React.useState<string[]>([]);

  const { data: leads } = useQuery({
    queryKey: ["leads", "all"],
    queryFn: () => getLeads({ limit: 100 }),
    select: (res) => (res.data || []) as Lead[],
  });

  const createMutation = useMutation({
    mutationFn: (payload: Record<string, any>) => createCampaign(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["campaigns"] });
      toast.success("Campaign created successfully");
      handleClose();
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || "Failed to create campaign"),
  });

  const handleClose = () => {
    setName("");
    setDescription("");
    setType("AI_CALL");
    setLanguage("hinglish");
    setScheduledAt("");
    setSelectedLeadIds([]);
    onOpenChange(false);
  };

  const toggleLead = (id: string) => {
    setSelectedLeadIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleCreate = () => {
    if (!name.trim()) {
      toast.error("Campaign name is required");
      return;
    }

    const payload: Record<string, any> = {
      name,
      description: description || undefined,
      type,
      leadIds: selectedLeadIds.length > 0 ? selectedLeadIds : undefined,
    };

    if (type === "AI_CALL") {
      payload.language = language;
    }

    if (scheduledAt) {
      payload.scheduledAt = scheduledAt;
    }

    createMutation.mutate(payload);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) handleClose(); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto max-w-xl">
        <DialogHeader>
          <DialogTitle>Create Campaign</DialogTitle>
          <DialogDescription>
            Set up a new campaign to reach your leads.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <Input
            label="Campaign Name *"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Q1 Follow-up Campaign"
          />

          <Input
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Campaign description..."
          />

          <Select
            label="Campaign Type"
            value={type}
            onValueChange={setType}
            options={campaignTypes}
          />

          {type === "AI_CALL" && (
            <Select
              label="Language"
              value={language}
              onValueChange={setLanguage}
              options={languages}
            />
          )}

          <Input
            label="Schedule (optional)"
            type="datetime-local"
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
          />

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">
              Select Leads ({selectedLeadIds.length} selected)
            </label>
            <div className="max-h-32 overflow-y-auto rounded-lg border border-gray-200 divide-y divide-gray-100">
              {(!leads || leads.length === 0) ? (
                <div className="p-3 text-center text-sm text-gray-400">No leads available</div>
              ) : (
                leads.map((lead) => {
                  const selected = selectedLeadIds.includes(lead.id);
                  const fullName = `${lead.firstName}${lead.lastName ? " " + lead.lastName : ""}`;
                  return (
                    <button
                      key={lead.id}
                      onClick={() => toggleLead(lead.id)}
                      className={`flex w-full items-center gap-2 px-3 py-2 text-left text-sm transition-colors ${
                        selected ? "bg-blue-50" : "hover:bg-gray-50"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => {}}
                        className="h-4 w-4 rounded border-gray-300 text-blue-600"
                      />
                      <span className="flex-1">{fullName}</span>
                      <span className="text-xs text-gray-400">{lead.phone}</span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={handleClose}>Cancel</Button>
            <Button onClick={handleCreate} loading={createMutation.isPending}>
              Create Campaign
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
