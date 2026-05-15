"use client";

import * as React from "react";
import { Phone, Upload, Webhook, Loader2, CheckCircle2, AlertCircle, ArrowRight, Copy } from "lucide-react";
import { initiateSingleCall, initiateCsvBulkCall } from "@/lib/api";
import { getAgents } from "@/lib/api";
import { Agent } from "@/types";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { toast } from "sonner";

const languages = [
  { value: "hinglish", label: "Hinglish" },
  { value: "hi", label: "Hindi" },
  { value: "en", label: "English" },
  { value: "gu", label: "Gujarati" },
  { value: "bn", label: "Bengali" },
  { value: "mr", label: "Marathi" },
  { value: "ta", label: "Tamil" },
  { value: "te", label: "Telugu" },
  { value: "kn", label: "Kannada" },
];

export function OutboundCallPanel() {
  const [activeTab, setActiveTab] = React.useState<"single" | "csv" | "webhook">("single");
  const [agents, setAgents] = React.useState<Agent[]>([]);
  const [selectedAgentId, setSelectedAgentId] = React.useState("");
  const [language, setLanguage] = React.useState("hinglish");

  // Single call state
  const [phoneNumber, setPhoneNumber] = React.useState("");
  const [leadName, setLeadName] = React.useState("");
  const [singleLoading, setSingleLoading] = React.useState(false);
  const [singleResult, setSingleResult] = React.useState<null | { success: boolean; message: string }>(null);

  // CSV state
  const [csvText, setCsvText] = React.useState("");
  const [campaignName, setCampaignName] = React.useState("");
  const [csvLoading, setCsvLoading] = React.useState(false);
  const [csvResult, setCsvResult] = React.useState<null | { queued: number; failed: number; errors: string[] }>(null);

  React.useEffect(() => {
    getAgents().then((res) => {
      const list = (Array.isArray(res) ? res : res.data || []) as Agent[];
      setAgents(list.filter((a) => a.isActive));
      if (list.length > 0) setSelectedAgentId(list[0].id);
    }).catch(() => {});
  }, []);

  const agentOptions = React.useMemo(() => {
    return agents.map((a) => ({ value: a.id, label: a.name }));
  }, [agents]);

  const handleSingleCall = async () => {
    if (!phoneNumber.trim()) {
      toast.error("Phone number is required");
      return;
    }
    setSingleLoading(true);
    setSingleResult(null);
    try {
      const result = await initiateSingleCall(phoneNumber.trim(), leadName.trim() || undefined, language, selectedAgentId || undefined);
      setSingleResult({ success: true, message: "Call initiated successfully" });
      toast.success("Call initiated!");
    } catch (error: any) {
      setSingleResult({ success: false, message: error?.response?.data?.message || "Failed to initiate call" });
      toast.error(error?.response?.data?.message || "Failed to initiate call");
    } finally {
      setSingleLoading(false);
    }
  };

  const handleCsvBulk = async () => {
    const lines = csvText.split(/\n|,/).map((s) => s.trim()).filter((s) => s.length > 0);
    if (lines.length === 0) {
      toast.error("Please enter at least one phone number");
      return;
    }
    setCsvLoading(true);
    setCsvResult(null);
    try {
      const result = await initiateCsvBulkCall(lines, campaignName.trim() || undefined, language, selectedAgentId || undefined);
      setCsvResult(result);
      if (result.queued > 0) toast.success(`${result.queued} calls queued`);
      if (result.failed > 0) toast.error(`${result.failed} calls failed`);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Failed to process CSV");
    } finally {
      setCsvLoading(false);
    }
  };

  const webhookUrl = typeof window !== "undefined" ? `${window.location.origin.replace("3000", "4000")}/api/v1/calls/webhook` : "";

  const copyWebhookUrl = () => {
    navigator.clipboard.writeText(webhookUrl);
    toast.success("Webhook URL copied!");
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
        <h3 className="text-lg font-semibold text-gray-900">Outbound Calls</h3>
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab("single")}
            className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
              activeTab === "single" ? "bg-blue-50 text-blue-700" : "text-gray-600 hover:bg-gray-50"
            }`}
          >
            Quick Dial
          </button>
          <button
            onClick={() => setActiveTab("csv")}
            className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
              activeTab === "csv" ? "bg-blue-50 text-blue-700" : "text-gray-600 hover:bg-gray-50"
            }`}
          >
            CSV Bulk
          </button>
          <button
            onClick={() => setActiveTab("webhook")}
            className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
              activeTab === "webhook" ? "bg-blue-50 text-blue-700" : "text-gray-600 hover:bg-gray-50"
            }`}
          >
            Webhook
          </button>
        </div>
      </div>

      <div className="p-6 space-y-5">
        {/* Common Settings */}
        <div className="grid gap-4 sm:grid-cols-2">
          {agents.length > 0 && (
            <Select
              label="AI Agent"
              value={selectedAgentId}
              onValueChange={setSelectedAgentId}
              options={agentOptions}
            />
          )}
          <Select
            label="Language"
            value={language}
            onValueChange={setLanguage}
            options={languages}
          />
        </div>

        {/* Quick Dial */}
        {activeTab === "single" && (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Phone Number *</label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="h-10 w-full rounded-lg border border-gray-200 pl-10 pr-4 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Lead Name (optional)</label>
                <input
                  type="text"
                  value={leadName}
                  onChange={(e) => setLeadName(e.target.value)}
                  placeholder="John Doe"
                  className="h-10 w-full rounded-lg border border-gray-200 px-4 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>

            {singleResult && (
              <div className={`rounded-lg p-3 flex items-center gap-2 ${singleResult.success ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
                {singleResult.success ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
                <p className="text-sm font-medium">{singleResult.message}</p>
              </div>
            )}

            <Button onClick={handleSingleCall} disabled={singleLoading || !phoneNumber.trim()} className="w-full sm:w-auto">
              {singleLoading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Calling...
                </>
              ) : (
                <>
                  <Phone className="h-4 w-4 mr-2" /> Start Call
                </>
              )}
            </Button>
          </div>
        )}

        {/* CSV Bulk */}
        {activeTab === "csv" && (
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Phone Numbers</label>
              <p className="text-xs text-gray-500">Enter one number per line, or comma-separated</p>
              <textarea
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder="+919876543210
+919876543211
+919876543212"
                rows={5}
                className="w-full rounded-lg border border-gray-200 p-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-mono"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Campaign Name (optional)</label>
              <input
                type="text"
                value={campaignName}
                onChange={(e) => setCampaignName(e.target.value)}
                placeholder="Summer Sale Campaign"
                className="h-10 w-full rounded-lg border border-gray-200 px-4 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            {csvResult && (
              <div className="rounded-lg bg-gray-50 p-4 space-y-2">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1.5 text-green-600">
                    <CheckCircle2 className="h-4 w-4" />
                    <span className="text-sm font-medium">{csvResult.queued} queued</span>
                  </div>
                  {csvResult.failed > 0 && (
                    <div className="flex items-center gap-1.5 text-red-600">
                      <AlertCircle className="h-4 w-4" />
                      <span className="text-sm font-medium">{csvResult.failed} failed</span>
                    </div>
                  )}
                </div>
                {csvResult.errors.length > 0 && (
                  <div className="text-xs text-red-600 space-y-1">
                    {csvResult.errors.map((err, i) => (
                      <p key={i}>{err}</p>
                    ))}
                  </div>
                )}
              </div>
            )}

            <Button onClick={handleCsvBulk} disabled={csvLoading || !csvText.trim()} className="w-full sm:w-auto">
              {csvLoading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Processing...
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4 mr-2" /> Start Bulk Calls
                </>
              )}
            </Button>
          </div>
        )}

        {/* Webhook */}
        {activeTab === "webhook" && (
          <div className="space-y-4">
            <div className="rounded-lg bg-blue-50 p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Webhook className="h-5 w-5 text-blue-600" />
                <h4 className="text-sm font-semibold text-blue-900">Webhook Endpoint</h4>
              </div>
              <p className="text-sm text-blue-700">
                Send a POST request to this URL to trigger an outbound call from any external system.
              </p>
              <div className="flex items-center gap-2">
                <code className="flex-1 rounded bg-white px-3 py-2 text-xs font-mono text-gray-700 border border-blue-100 break-all">
                  POST {webhookUrl}
                </code>
                <Button variant="outline" size="sm" onClick={copyWebhookUrl}>
                  <Copy className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-sm font-semibold text-gray-900">Example Request</h4>
              <pre className="rounded-lg bg-gray-900 p-4 text-xs text-gray-300 overflow-x-auto font-mono">
{`curl -X POST ${webhookUrl} \\
  -H "Content-Type: application/json" \\
  -d '{
    "phoneNumber": "+919876543210",
    "name": "Rahul Sharma",
    "agentId": "${selectedAgentId || "your-agent-id"}",
    "language": "${language}"
  }'`}
              </pre>
            </div>

            <div className="rounded-lg bg-amber-50 p-3 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
              <p className="text-xs text-amber-700">
                This endpoint is public (no auth required). The system will find the specified agent (or use the default active agent) and initiate the call.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
