"use client";

import * as React from "react";
import { Search, Phone, Loader2, CheckCircle2, XCircle, Radio, Bot } from "lucide-react";
import { initiateCall, getAgents } from "@/lib/api";
import { Lead, Agent } from "@/types";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { cn, formatPhone } from "@/lib/utils";
import { toast } from "sonner";

const languages = [
  { value: "hi", label: "Hindi" },
  { value: "en", label: "English" },
  { value: "hi-en", label: "Hinglish" },
  { value: "gu", label: "Gujarati" },
  { value: "bn", label: "Bengali" },
  { value: "mr", label: "Marathi" },
  { value: "ta", label: "Tamil" },
  { value: "te", label: "Telugu" },
  { value: "kn", label: "Kannada" },
  { value: "ml", label: "Malayalam" },
];

type CallStatus = "idle" | "initiating" | "ringing" | "completed" | "failed";

interface InitiateCallModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  leads?: Lead[];
  selectedLeadId?: string;
}

export function InitiateCallModal({ open, onOpenChange, leads = [], selectedLeadId }: InitiateCallModalProps) {
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedLead, setSelectedLead] = React.useState<Lead | null>(null);
  const [language, setLanguage] = React.useState("hi-en");
  const [selectedAgentId, setSelectedAgentId] = React.useState("all");
  const [callStatus, setCallStatus] = React.useState<CallStatus>("idle");
  const [agents, setAgents] = React.useState<Agent[]>([]);

  React.useEffect(() => {
    if (open) {
      getAgents().then((res) => {
        const list = (Array.isArray(res) ? res : res.data || []) as Agent[];
        setAgents(list);
      }).catch(() => {});
    } else {
      setAgents([]);
    }
  }, [open]);

  React.useEffect(() => {
    if (selectedLeadId && leads.length > 0) {
      const lead = leads.find((l) => l.id === selectedLeadId);
      if (lead) setSelectedLead(lead);
    }
  }, [selectedLeadId, leads]);

  const filteredLeads = leads.filter(
    (l) =>
      `${l.firstName} ${l.lastName || ""}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
      l.phone.includes(searchQuery),
  );

  const agentOptions = React.useMemo(() => {
    const opts = [{ value: "all", label: "Default Agent" }];
    agents.filter((a) => a.isActive).forEach((a) => {
      opts.push({ value: a.id, label: a.name });
    });
    return opts;
  }, [agents]);

  const selectedAgent = agents.find((a) => a.id === selectedAgentId);

  const handleStartCall = async () => {
    if (!selectedLead) return;
    setCallStatus("initiating");
    try {
      const agentId = selectedAgentId !== "all" ? selectedAgentId : undefined;
      await initiateCall(selectedLead.id, language, agentId);
      setCallStatus("ringing");
      setTimeout(() => {
        setCallStatus("completed");
        toast.success("Call connected successfully");
      }, 3000);
    } catch (error: any) {
      setCallStatus("failed");
      toast.error(error?.response?.data?.message || "Failed to initiate call");
    }
  };

  const handleClose = () => {
    setCallStatus("idle");
    setSelectedLead(null);
    setSearchQuery("");
    setSelectedAgentId("all");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-h-[90vh] overflow-y-auto max-w-xl">
        <DialogHeader>
          <DialogTitle>Initiate AI Call</DialogTitle>
          <DialogDescription>
            Select a lead and configure the AI call settings.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {callStatus === "idle" && (
            <>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Select Lead *</label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by name or phone..."
                    className="h-10 w-full rounded-lg border border-gray-200 pl-10 pr-4 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
                <div className="max-h-40 overflow-y-auto rounded-lg border border-gray-200 divide-y divide-gray-100">
                  {filteredLeads.length === 0 ? (
                    <div className="p-4 text-center text-sm text-gray-400">No leads found</div>
                  ) : (
                    filteredLeads.map((lead) => {
                      const isSelected = selectedLead?.id === lead.id;
                      const fullName = `${lead.firstName}${lead.lastName ? " " + lead.lastName : ""}`;
                      return (
                        <button
                          key={lead.id}
                          onClick={() => setSelectedLead(lead)}
                          className={cn(
                            "flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors",
                            isSelected ? "bg-blue-50" : "hover:bg-gray-50",
                          )}
                        >
                          <Avatar name={fullName} size="sm" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900">{fullName}</p>
                            <p className="text-xs text-gray-500">{formatPhone(lead.phone)}</p>
                          </div>
                          {lead.company && (
                            <span className="text-xs text-gray-400">{lead.company}</span>
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {selectedLead && (
                <>
                  <div className="rounded-lg bg-blue-50 p-3">
                    <p className="text-xs text-blue-600 font-medium">Selected Lead</p>
                    <p className="text-sm font-semibold text-gray-900 mt-1">
                      {selectedLead.firstName} {selectedLead.lastName}
                    </p>
                    <p className="text-xs text-gray-600">{formatPhone(selectedLead.phone)}</p>
                  </div>

                  <Select
                    label="Language"
                    value={language}
                    onValueChange={setLanguage}
                    options={languages}
                  />

                  {agents.length > 0 && (
                    <Select
                      label="AI Agent"
                      value={selectedAgentId}
                      onValueChange={setSelectedAgentId}
                      options={agentOptions}
                    />
                  )}

                  {selectedAgent && (
                    <div className="rounded-lg bg-purple-50 p-3 flex items-center gap-3">
                      <Bot className="h-5 w-5 text-purple-600 shrink-0" />
                      <div>
                        <p className="text-sm font-medium text-gray-900">{selectedAgent.name}</p>
                        <p className="text-xs text-gray-500">{selectedAgent.description || "No description"}</p>
                      </div>
                    </div>
                  )}

                  <Button className="w-full" size="lg" onClick={handleStartCall}>
                    <Phone className="h-4 w-4 mr-2" /> Start AI Call
                  </Button>
                </>
              )}
            </>
          )}

          {callStatus === "initiating" && (
            <div className="py-8 text-center space-y-4">
              <Loader2 className="mx-auto h-10 w-10 animate-spin text-blue-600" />
              <div>
                <p className="text-base font-semibold text-gray-900">Initiating Call...</p>
                <p className="text-sm text-gray-500">Connecting to {selectedLead?.firstName}</p>
              </div>
            </div>
          )}

          {callStatus === "ringing" && (
            <div className="py-8 text-center space-y-4">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-50">
                <Radio className="h-8 w-8 text-green-500 animate-pulse" />
              </div>
              <div>
                <p className="text-base font-semibold text-gray-900">Call In Progress</p>
                <p className="text-sm text-gray-500">AI is talking to {selectedLead?.firstName}</p>
              </div>
              <div className="flex justify-center gap-3">
                <Button variant="danger">End Call</Button>
                <Button variant="outline" onClick={handleClose}>Minimize</Button>
              </div>
            </div>
          )}

          {callStatus === "completed" && (
            <div className="py-8 text-center space-y-4">
              <CheckCircle2 className="mx-auto h-12 w-12 text-green-500" />
              <div>
                <p className="text-base font-semibold text-gray-900">Call Completed</p>
                <p className="text-sm text-gray-500">AI has finished the conversation</p>
              </div>
              <Button onClick={handleClose}>Done</Button>
            </div>
          )}

          {callStatus === "failed" && (
            <div className="py-8 text-center space-y-4">
              <XCircle className="mx-auto h-12 w-12 text-red-500" />
              <div>
                <p className="text-base font-semibold text-gray-900">Call Failed</p>
                <p className="text-sm text-gray-500">Could not connect to the lead. Please try again.</p>
              </div>
              <div className="flex justify-center gap-2">
                <Button variant="outline" onClick={() => setCallStatus("idle")}>Try Again</Button>
                <Button onClick={handleClose}>Close</Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
