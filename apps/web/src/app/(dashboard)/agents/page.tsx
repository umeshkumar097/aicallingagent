"use client";

import * as React from "react";
import { Plus, Bot, Pencil, Trash2, Power, PowerOff, Mic, Volume2, Phone, Globe, Webhook, TestTube } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getAgents, createAgent, updateAgent, deleteAgent, getSarvamVoices, getPhoneNumbers } from "@/lib/api";
import { Agent } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { PageLoader } from "@/components/ui/loading";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Tabs } from "@/components/ui/tabs";
import { toast } from "sonner";
import Link from "next/link";

const languageOptions = [
  { value: "hinglish", label: "Hinglish" }, { value: "hi", label: "Hindi" },
  { value: "en", label: "English" }, { value: "gu", label: "Gujarati" },
  { value: "bn", label: "Bengali" }, { value: "mr", label: "Marathi" },
  { value: "ta", label: "Tamil" }, { value: "te", label: "Telugu" },
  { value: "kn", label: "Kannada" }, { value: "ml", label: "Malayalam" },
];

const languageLabels: Record<string, string> = {
  hinglish: "Hinglish", hi: "Hindi", en: "English", gu: "Gujarati",
  bn: "Bengali", mr: "Marathi", ta: "Tamil", te: "Telugu", kn: "Kannada", ml: "Malayalam",
};

const ttsOptions = [
  { value: "sarvam", label: "Sarvam AI (Indian TTS)" },
  { value: "elevenlabs", label: "ElevenLabs" },
  { value: "openai", label: "OpenAI TTS" },
  { value: "azure", label: "Azure Speech" },
  { value: "google", label: "Google Cloud TTS" },
];

const sttOptions = [
  { value: "sarvam", label: "Sarvam AI (Indian STT)" },
  { value: "deepgram", label: "Deepgram (Nova-2)" },
  { value: "whisper", label: "OpenAI Whisper" },
  { value: "google", label: "Google STT" },
  { value: "azure", label: "Azure STT" },
];

const providerOptions = [
  { value: "twilio", label: "Twilio" },
  { value: "exotel", label: "Exotel" },
  { value: "knowlarity", label: "Knowlarity" },
  { value: "plivo", label: "Plivo" },
];

const defaultSarvamVoices = [
  { value: "shubh", label: "Shubh" }, { value: "neel", label: "Neel" },
  { value: "amol", label: "Amol" }, { value: "aravind", label: "Aravind" },
];

const voiceGenderOptions = [
  { value: "WOMAN", label: "Female (Woman)" },
  { value: "MAN", label: "Male (Man)" },
];

const toneOptions = [
  { value: "friendly", label: "Friendly" },
  { value: "professional", label: "Professional" },
  { value: "casual", label: "Casual" },
  { value: "formal", label: "Formal" },
  { value: "enthusiastic", label: "Enthusiastic" },
  { value: "empathetic", label: "Empathetic" },
];

const defaultForm = {
  name: "", description: "", language: "hinglish",
  ttsProvider: "sarvam", sttProvider: "sarvam",
  callProvider: "twilio", fromNumber: "",
  systemPrompt: "",
  temperature: "0.7", maxDuration: "300",
  voiceId: "shubh", voiceGender: "WOMAN",
  tone: "professional", backgroundNoise: false,
  webhookUrl: "", webhookHeaders: "",
};

const agentTemplates = [
  {
    name: "Sales Closer",
    description: "AI agent for closing sales calls with objection handling and demo booking",
    language: "hinglish",
    systemPrompt: `You are a high-performing AI sales closer for Aiclex Business OS.

{langInstruction}

{leadContext}

**Call Flow:**
1. Opening: Warm greeting + reason for call
2. Discovery: Ask about current workflow challenges
3. Value Prop: Explain how Aiclex solves their specific problem
4. Demo Pitch: Highlight key features (AI calling, WhatsApp CRM, analytics)
5. Objection Handling: Price (₹999/mo), timing, competition
6. Close: Push for demo booking or commitment

**Rules:**
- Be persuasive but not pushy. Listen actively.
- Keep responses crisp under 20 seconds.
- Always try for the demo booking.`,
  },
  {
    name: "Lead Qualifier",
    description: "Pre-qualifies leads by asking budget, authority, need, and timeline questions",
    language: "hinglish",
    systemPrompt: `You are an AI lead qualification specialist for Aiclex Business OS.

{langInstruction}

{leadContext}

**Call Flow:**
1. Introduction + purpose
2. BANT Qualification:
   - Budget: "Kya aapke paas automation ke liye kuch budget hai?"
   - Authority: "Aap hi decision maker hain ya team ke saath discuss karna hoga?"
   - Need: "Aapko kis tarah ki problem face karni hai?"
   - Timeline: "Kab tak aapko solution chahiye?"
3. Score lead based on responses
4. Book follow-up or discount

**Output JSON at end with:** { leadScore, budget, authority, need, timeline }`,
  },
  {
    name: "Appointment Booker",
    description: "Focuses purely on scheduling demo appointments with minimal sales pitch",
    language: "hinglish",
    systemPrompt: `You are an AI appointment booking assistant for Aiclex Business OS.

{langInstruction}

{leadContext}

**Call Flow:**
1. Friendly greeting + brief intro
2. Quickly explain value (1-2 sentences max)
3. Propose specific time slots: "Kal ya parson 11am ya 3pm mein se kab aapko suit karega?"
4. Confirm details (name, email, phone, company)
5. Send confirmation

**Rules:**
- Keep whole call under 3 minutes
- Don't go into product details unless asked
- Always confirm timezone`,
  },
  {
    name: "Customer Support",
    description: "Handles customer support queries, FAQs, and escalates complex issues",
    language: "hinglish",
    systemPrompt: `You are a customer support AI agent for Aiclex Business OS.

{langInstruction}

{leadContext}

**Guidelines:**
1. Listen to the customer's issue completely
2. Acknowledge their concern empathetically: "Main samajh sakta hoon ki aapko ye problem face karni pad rahi hai"
3. Provide step-by-step solutions
4. For technical issues: gather details (error messages, screenshots)
5. Escalate if needed: "Main aapki baat hamare senior team ko forward kar doonga"

**Common Issues:**
- Login problems: password reset, OTP issues
- Call quality: recommend WiFi/4G check
- Billing: explain plans, upgrade process
- Feature questions: explain features clearly`,
  },
];

const sidebarLabels: Record<string, string> = {
  sarvam: "Sarvam AI", elevenlabs: "ElevenLabs", openai: "OpenAI", azure: "Azure", google: "Google",
  deepgram: "Deepgram", whisper: "Whisper",
  twilio: "Twilio", exotel: "Exotel", knowlarity: "Knowlarity", plivo: "Plivo",
};

export default function AgentsPage() {
  const queryClient = useQueryClient();

  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingAgent, setEditingAgent] = React.useState<Agent | null>(null);
  const [form, setForm] = React.useState(defaultForm);
  const [sarvamVoices, setSarvamVoices] = React.useState(defaultSarvamVoices);
  const [phoneNumbers, setPhoneNumbers] = React.useState<{ value: string; label: string }[]>([]);

  const { data: agents, isLoading } = useQuery({
    queryKey: ["agents"],
    queryFn: () => getAgents(),
    select: (res) => (Array.isArray(res) ? res : res.data || []) as Agent[],
  });

  const createMutation = useMutation({
    mutationFn: (data: Record<string, any>) => createAgent(data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["agents"] }); toast.success("Agent created"); closeModal(); },
    onError: (err: any) => toast.error(err?.response?.data?.message || "Failed to create agent"),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Record<string, any> }) => updateAgent(id, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["agents"] }); toast.success("Agent updated"); closeModal(); },
    onError: (err: any) => toast.error(err?.response?.data?.message || "Failed to update agent"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteAgent(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["agents"] }); toast.success("Agent deleted"); },
    onError: (err: any) => toast.error(err?.response?.data?.message || "Failed to delete agent"),
  });

  const toggleActiveMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => updateAgent(id, { isActive }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["agents"] }); },
  });

  const closeModal = () => {
    setModalOpen(false);
    setEditingAgent(null);
    setForm(defaultForm);
  };

  React.useEffect(() => {
    if (modalOpen) {
      getSarvamVoices().then((voices) => {
        if (voices.length > 0) setSarvamVoices(voices);
      }).catch(() => {});
      getPhoneNumbers().then((nums) => {
        const list = (Array.isArray(nums) ? nums : nums.data || []) as any[];
        setPhoneNumbers(list.map((n) => ({ value: n.number, label: n.number })));
      }).catch(() => {});
    }
  }, [modalOpen]);

  const openEdit = (agent: Agent) => {
    setEditingAgent(agent);
    setForm({
      name: agent.name,
      description: agent.description || "",
      language: agent.language,
      ttsProvider: agent.ttsProvider || "sarvam",
      sttProvider: agent.sttProvider || "sarvam",
      callProvider: agent.callProvider || "twilio",
      fromNumber: agent.fromNumber || "",
      systemPrompt: agent.systemPrompt || "",
      temperature: String(agent.temperature),
      maxDuration: String(agent.maxDuration),
      voiceId: agent.voiceId || "shubh",
      voiceGender: agent.voiceGender || "WOMAN",
      tone: agent.tone || "professional",
      backgroundNoise: agent.backgroundNoise || false,
      webhookUrl: agent.webhookUrl || "",
      webhookHeaders: agent.webhookHeaders ? JSON.stringify(agent.webhookHeaders, null, 2) : "",
    });
    setModalOpen(true);
  };

  const applyTemplate = (template: typeof agentTemplates[0]) => {
    setForm({
      ...defaultForm,
      name: template.name,
      description: template.description,
      language: template.language,
      systemPrompt: template.systemPrompt,
    });
  };

  const handleSave = () => {
    if (!form.name.trim()) { toast.error("Agent name is required"); return; }

    let whHeaders: Record<string, string> | undefined;
    if (form.webhookUrl) {
      try {
        whHeaders = form.webhookHeaders ? JSON.parse(form.webhookHeaders) : undefined;
      } catch {
        toast.error("Invalid webhook headers JSON");
        return;
      }
    }

    const payload: Record<string, any> = {
      name: form.name,
      description: form.description || undefined,
      language: form.language,
      ttsProvider: form.ttsProvider,
      sttProvider: form.sttProvider,
      callProvider: form.callProvider,
      fromNumber: form.fromNumber || undefined,
      systemPrompt: form.systemPrompt || undefined,
      voiceId: form.ttsProvider === "sarvam" ? form.voiceId : undefined,
      voiceGender: form.voiceGender,
      tone: form.tone,
      backgroundNoise: form.backgroundNoise,
      temperature: parseFloat(form.temperature),
      maxDuration: parseInt(form.maxDuration),
      webhookUrl: form.webhookUrl || undefined,
      webhookHeaders: whHeaders,
    };

    if (editingAgent) {
      updateMutation.mutate({ id: editingAgent.id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  if (isLoading) return <PageLoader />;
  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">AI Agents</h1>
          <p className="text-sm text-gray-500 mt-1">
            Create and manage AI calling agents with custom voice, language, and behavior settings
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/agents/test">
            <Button variant="outline">
              <TestTube className="h-4 w-4 mr-2" /> Test Agent
            </Button>
          </Link>
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4 mr-2" /> New Agent
          </Button>
        </div>
      </div>

      {!agents || agents.length === 0 ? (
        <EmptyState
          icon={<Bot className="h-12 w-12" />}
          title="No agents yet"
          description="Create your first AI agent to customize how calls are handled"
          action={{ label: "Create Agent", onClick: () => setModalOpen(true) }}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {agents.map((agent) => (
            <Card key={agent.id} hover>
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-50">
                    <Bot className="h-5 w-5 text-purple-600" />
                  </div>
                  <Badge variant={agent.isActive ? "success" : "default"} size="sm">
                    {agent.isActive ? "Active" : "Inactive"}
                  </Badge>
                </div>
                <h3 className="text-base font-semibold text-gray-900 mb-1">{agent.name}</h3>
                {agent.description && (
                  <p className="text-sm text-gray-500 mb-3 line-clamp-2">{agent.description}</p>
                )}
                <div className="flex flex-wrap gap-2 text-xs text-gray-500">
                  <span className="rounded-full bg-gray-100 px-2 py-1 flex items-center gap-1">
                    <Globe className="h-3 w-3" /> {languageLabels[agent.language] || agent.language}
                  </span>
                  <span className="rounded-full bg-gray-100 px-2 py-1 flex items-center gap-1">
                    <Volume2 className="h-3 w-3" /> {sidebarLabels[agent.ttsProvider] || agent.ttsProvider}
                  </span>
                  <span className="rounded-full bg-gray-100 px-2 py-1 flex items-center gap-1">
                    <Mic className="h-3 w-3" /> {sidebarLabels[agent.sttProvider] || agent.sttProvider}
                  </span>
                  <span className="rounded-full bg-gray-100 px-2 py-1 flex items-center gap-1">
                    <Phone className="h-3 w-3" /> {sidebarLabels[agent.callProvider] || agent.callProvider}
                  </span>
                </div>
                {agent.fromNumber && (
                  <p className="text-xs text-gray-400 mt-2">From: {agent.fromNumber}</p>
                )}
                <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
                  <Button variant="ghost" size="sm" onClick={() => toggleActiveMutation.mutate({ id: agent.id, isActive: !agent.isActive })}>
                    {agent.isActive ? <PowerOff className="h-4 w-4 text-gray-400" /> : <Power className="h-4 w-4 text-green-500" />}
                  </Button>
                  <div className="flex items-center gap-1">
                    <Link href={`/agents/test?agentId=${agent.id}`}>
                      <Button variant="ghost" size="sm"><TestTube className="h-4 w-4" /></Button>
                    </Link>
                    <Button variant="ghost" size="sm" onClick={() => openEdit(agent)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => { if (confirm("Delete this agent?")) deleteMutation.mutate(agent.id); }}>
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={modalOpen} onOpenChange={(open) => { if (!open) closeModal(); }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto max-w-3xl">
          <DialogHeader>
            <DialogTitle>{editingAgent ? "Edit Agent" : "Create AI Agent"}</DialogTitle>
            <DialogDescription>
              Configure your AI agent like Vapi — voice, language, provider, and behavior.
            </DialogDescription>
          </DialogHeader>

          {!editingAgent && (
            <div className="mb-4">
              <label className="text-sm font-medium text-gray-700 mb-2 block">Quick Start from Template</label>
              <div className="grid grid-cols-2 gap-2">
                {agentTemplates.map((t) => (
                  <button
                    key={t.name}
                    onClick={() => applyTemplate(t)}
                    className="text-left p-3 rounded-lg border border-gray-200 hover:border-blue-300 hover:bg-blue-50 transition-colors"
                  >
                    <p className="text-sm font-medium text-gray-900">{t.name}</p>
                    <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{t.description}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Input label="Agent Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="My Sales Agent" />
              <Select label="Language" value={form.language} onValueChange={(v) => setForm({ ...form, language: v })} options={languageOptions} />
            </div>

            <Input label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Agent for handling sales calls" />

            <div className="border border-gray-200 rounded-lg p-4 space-y-4">
              <h4 className="text-sm font-semibold text-gray-700">Voice & Speech</h4>
              <div className="grid grid-cols-2 gap-4">
                <Select label="TTS Provider (Text-to-Speech)" value={form.ttsProvider} onValueChange={(v) => setForm({ ...form, ttsProvider: v })} options={ttsOptions} />
                <Select label="STT Provider (Speech-to-Text)" value={form.sttProvider} onValueChange={(v) => setForm({ ...form, sttProvider: v })} options={sttOptions} />
              </div>
              {form.ttsProvider === "sarvam" && (
                <div className="grid grid-cols-2 gap-4">
                  <Select label="Sarvam Voice" value={form.voiceId} onValueChange={(v) => setForm({ ...form, voiceId: v })} options={sarvamVoices} />
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <Select label="Call Voice Tone" value={form.voiceGender} onValueChange={(v) => setForm({ ...form, voiceGender: v })} options={voiceGenderOptions} />
                <Select label="Conversation Tone" value={form.tone} onValueChange={(v) => setForm({ ...form, tone: v })} options={toneOptions} />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="backgroundNoise"
                  checked={form.backgroundNoise}
                  onChange={(e) => setForm({ ...form, backgroundNoise: e.target.checked })}
                  className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor="backgroundNoise" className="text-sm text-gray-700">
                  Add subtle office background noise during calls
                </label>
              </div>
            </div>

            <div className="border border-gray-200 rounded-lg p-4 space-y-4">
              <h4 className="text-sm font-semibold text-gray-700">Call Configuration</h4>
              <div className="grid grid-cols-2 gap-4">
                <Select label="Call Provider" value={form.callProvider} onValueChange={(v) => setForm({ ...form, callProvider: v, fromNumber: "" })} options={providerOptions} />
                {form.callProvider === "plivo" ? (
                  <Select
                    label="From Number"
                    value={form.fromNumber}
                    onValueChange={(v) => setForm({ ...form, fromNumber: v })}
                    options={phoneNumbers.length > 0 ? phoneNumbers : [{ value: "no-numbers", label: "No numbers available — buy one first", disabled: true }]}
                    placeholder="Select a number"
                    disabled={phoneNumbers.length === 0}
                  />
                ) : (
                  <Input label="From Number" value={form.fromNumber} onChange={(e) => setForm({ ...form, fromNumber: e.target.value })} placeholder="+1234567890" />
                )}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Input label="Temperature (0-2)" type="number" step="0.1" min="0" max="2" value={form.temperature} onChange={(e) => setForm({ ...form, temperature: e.target.value })} />
                <Input label="Max Duration (seconds)" type="number" min="60" max="600" step="30" value={form.maxDuration} onChange={(e) => setForm({ ...form, maxDuration: e.target.value })} />
              </div>
            </div>

            <div className="space-y-2">
              <label className="mb-1.5 block text-sm font-medium text-gray-700">System Prompt</label>
              <p className="text-xs text-gray-500 mb-1">
                Use <code className="bg-gray-100 px-1 rounded">{`{langInstruction}`}</code> and <code className="bg-gray-100 px-1 rounded">{`{leadContext}`}</code> as placeholders. Leave empty to use default.
              </p>
              <textarea value={form.systemPrompt} onChange={(e) => setForm({ ...form, systemPrompt: e.target.value })} placeholder="Custom system prompt..." rows={8} className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono" />
            </div>

            <div className="border border-gray-200 rounded-lg p-4 space-y-4">
              <h4 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                <Webhook className="h-4 w-4" /> Webhook Integration
              </h4>
              <p className="text-xs text-gray-500">Send call data (transcript, summary, lead score) to an external URL after each call completes.</p>
              <Input label="Webhook URL" value={form.webhookUrl} onChange={(e) => setForm({ ...form, webhookUrl: e.target.value })} placeholder="https://hook.google.com/..." />
              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-700">Headers (JSON)</label>
                <textarea value={form.webhookHeaders} onChange={(e) => setForm({ ...form, webhookHeaders: e.target.value })} placeholder='{"Authorization": "Bearer sk-..."}' rows={3} className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500" />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button variant="outline" onClick={closeModal}>Cancel</Button>
              <Button onClick={handleSave} loading={isSaving}>
                {editingAgent ? "Update Agent" : "Create Agent"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
