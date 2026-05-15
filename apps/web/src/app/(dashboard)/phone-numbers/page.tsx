"use client";

import * as React from "react";
import { Phone, Search, ShoppingCart, Trash2, ShieldCheck, RefreshCw, UserCheck, Settings, PhoneCall, Globe, Plus, HelpCircle, ExternalLink, CheckCircle, XCircle, AlertCircle, RotateCcw, ArrowUpDown } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getPhoneNumbers, searchPhoneNumbers, purchasePhoneNumber, releasePhoneNumber, assignAgentToNumber, renewPhoneNumber, getKycStatus, createPhoneNumberPayment, getStripePublishableKey, getAgents } from "@/lib/api";
import { PhoneNumber, NumberSearchResult, Agent } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Spinner, PageLoader } from "@/components/ui/loading";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Table, Column } from "@/components/ui/table";
import { toast } from "sonner";
import Link from "next/link";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useStripe, useElements } from "@stripe/react-stripe-js";

const countryOptions = [
  { value: "IN", label: "🇮🇳 India" },
  { value: "US", label: "🇺🇸 USA" },
  { value: "GB", label: "🇬🇧 UK" },
  { value: "AE", label: "🇦🇪 UAE" },
  { value: "CA", label: "🇨🇦 Canada" },
];

function CheckoutForm({ amount, onSuccess, onCancel }: { amount: number; onSuccess: (piId: string) => void; onCancel: () => void }) {
  const stripe = useStripe();
  const elements = useElements();
  const [loading, setLoading] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    setLoading(true);
    const { error, paymentIntent } = await stripe.confirmPayment({ elements, redirect: "if_required" });
    if (error) { toast.error(error.message || "Payment failed"); setLoading(false); return; }
    if (paymentIntent?.status === "succeeded") onSuccess(paymentIntent.id);
    else { toast.error("Payment not completed"); setLoading(false); }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <PaymentElement />
      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={onCancel} disabled={loading}>Cancel</Button>
        <Button type="submit" disabled={!stripe || loading} loading={loading}>Pay ₹{amount.toFixed(2)}</Button>
      </div>
    </form>
  );
}

export default function PhoneNumbersPage() {
  const queryClient = useQueryClient();
  const [buyOpen, setBuyOpen] = React.useState(false);
  const [assignOpen, setAssignOpen] = React.useState(false);
  const [assignNumberId, setAssignNumberId] = React.useState("");
  const [assignAgentId, setAssignAgentId] = React.useState("");

  // Buy modal state
  const [buyCountry, setBuyCountry] = React.useState("IN");
  const [buyResults, setBuyResults] = React.useState<NumberSearchResult[]>([]);
  const [buySearchLoading, setBuySearchLoading] = React.useState(false);
  const [selectedNumber, setSelectedNumber] = React.useState<NumberSearchResult | null>(null);
  const [paymentStep, setPaymentStep] = React.useState<"search" | "confirm" | "pay">("search");
  const [paymentIntent, setPaymentIntent] = React.useState<{ clientSecret: string; amount: number; paymentIntentId: string; breakdown?: { base: number; markup: number; gst: number; total: number } } | null>(null);
  const [stripePromise, setStripePromise] = React.useState<any>(null);

  const { data: myNumbers, isLoading: numbersLoading } = useQuery({
    queryKey: ["phone-numbers"],
    queryFn: () => getPhoneNumbers(),
    select: (res) => (Array.isArray(res) ? res : res.data || []) as PhoneNumber[],
  });

  const { data: agents } = useQuery({
    queryKey: ["agents"],
    queryFn: () => getAgents(),
    select: (res) => (Array.isArray(res) ? res : res.data || []) as Agent[],
  });

  const { data: kycData } = useQuery({ queryKey: ["kyc-status"], queryFn: () => getKycStatus() });
  const kycApproved = kycData?.status === "APPROVED";

  React.useEffect(() => {
    getStripePublishableKey().then((res) => {
      if (res.publishableKey) setStripePromise(loadStripe(res.publishableKey));
    }).catch(() => {});
  }, []);

  const purchaseMutation = useMutation({
    mutationFn: (params: { number: string; provider: string; paymentIntentId?: string }) =>
      purchasePhoneNumber(params.number, params.provider, params.paymentIntentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["phone-numbers"] });
      toast.success("Number purchased successfully");
      closeBuyModal();
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || "Purchase failed"),
  });

  const assignMutation = useMutation({
    mutationFn: ({ phoneNumberId, agentId }: { phoneNumberId: string; agentId: string }) =>
      assignAgentToNumber(phoneNumberId, agentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["phone-numbers"] });
      toast.success("Agent assigned to number");
      setAssignOpen(false);
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || "Assignment failed"),
  });

  const releaseMutation = useMutation({
    mutationFn: (id: string) => releasePhoneNumber(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["phone-numbers"] }); toast.success("Number released"); },
    onError: (err: any) => toast.error(err?.response?.data?.message || "Release failed"),
  });

  const renewMutation = useMutation({
    mutationFn: (id: string) => renewPhoneNumber(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["phone-numbers"] }); toast.success("Number renewed"); },
    onError: (err: any) => toast.error(err?.response?.data?.message || "Renewal failed"),
  });

  const handleSearchNumbers = async (country?: string) => {
    setBuySearchLoading(true);
    setBuyResults([]);
    try {
      const result = await searchPhoneNumbers({ country: country || buyCountry });
      setBuyResults(result.numbers || []);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Search failed");
    } finally {
      setBuySearchLoading(false);
    }
  };

  const openBuyModal = () => {
    if (!kycApproved) { toast.error("KYC approval required first"); return; }
    setBuyOpen(true);
    setPaymentStep("search");
    setBuyResults([]);
    setSelectedNumber(null);
    setPaymentIntent(null);
    handleSearchNumbers(buyCountry);
  };

  const closeBuyModal = () => {
    setBuyOpen(false);
    setPaymentStep("search");
    setSelectedNumber(null);
    setPaymentIntent(null);
  };

  const selectForPurchase = async (num: NumberSearchResult) => {
    setSelectedNumber(num);
    setPaymentStep("confirm");
    try {
      const pi = await createPhoneNumberPayment(num.number, num.provider);
      setPaymentIntent(pi);
      setPaymentStep("pay");
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Payment init failed");
    }
  };

  const handlePaymentSuccess = (paymentIntentId: string) => {
    if (!selectedNumber) return;
    purchaseMutation.mutate({ number: selectedNumber.number, provider: selectedNumber.provider, paymentIntentId });
  };

  const openAssign = (num: PhoneNumber) => {
    setAssignNumberId(num.id);
    setAssignAgentId(num.assignedAgentId || "");
    setAssignOpen(true);
  };

  const handleAssign = () => {
    if (!assignAgentId) { toast.error("Select an agent"); return; }
    assignMutation.mutate({ phoneNumberId: assignNumberId, agentId: assignAgentId });
  };

  const statusBadge = (status: string) => {
    const map: Record<string, { variant: "success" | "warning" | "danger" | "default"; label: string }> = {
      ACTIVE: { variant: "success", label: "Active" },
      PENDING: { variant: "warning", label: "Pending" },
      RELEASED: { variant: "danger", label: "Released" },
    };
    const s = map[status] || { variant: "default" as const, label: status };
    return <Badge variant={s.variant} size="sm">{s.label}</Badge>;
  };

  const renewDate = (num: PhoneNumber) => {
    if (!num.renewsAt) return "—";
    const d = new Date(num.renewsAt);
    const now = new Date();
    const days = Math.ceil((d.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    if (days < 0) return <span className="text-red-500">Overdue</span>;
    if (days <= 3) return <span className="text-orange-500">{d.toLocaleDateString("en-IN", { day: "numeric", month: "short" })} ({days}d)</span>;
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  };

  const columns: Column<PhoneNumber>[] = [
    { key: "number", header: "Phone Number", render: (n) => <span className="font-mono font-medium">{n.number}</span> },
    { key: "agent", header: "Assigned AI Agent", render: (n) => n.assignedAgent ? <span>{n.assignedAgent.name}</span> : <span className="text-gray-400">Unassigned</span> },
    { key: "provider", header: "Provider", render: (n) => <Badge variant="info" size="sm">{n.provider}</Badge> },
    { key: "purchasedAt", header: "Purchase Date", render: (n) => new Date(n.purchasedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) },
    { key: "renewsAt", header: "Renewal Date", render: (n) => renewDate(n) },
    { key: "monthlyCost", header: "Monthly Cost", render: (n) => {
      const base = n.monthlyCost;
      const markup = base * (n.markupPct || 20) / 100;
      const gst = (base + markup) * 0.18;
      const total = base + markup + gst;
      return (
        <div className="flex flex-col">
          <span className="font-medium">₹{total.toFixed(2)}</span>
          <span className="text-xs text-gray-400">incl. GST</span>
        </div>
      );
    } },
    { key: "status", header: "Status", render: (n) => statusBadge(n.status) },
    { key: "actions", header: "Actions", render: (n) => (
      <div className="flex items-center gap-1">
        <Button variant="ghost" size="xs" onClick={() => openAssign(n)} title="Assign Agent"><UserCheck className="h-3.5 w-3.5" /></Button>
        <Button variant="ghost" size="xs" title="Configure"><Settings className="h-3.5 w-3.5" /></Button>
        <Button variant="ghost" size="xs" title="Verify Caller ID"><ShieldCheck className="h-3.5 w-3.5" /></Button>
        {n.status === "ACTIVE" && (
          <Button variant="ghost" size="xs" onClick={() => renewMutation.mutate(n.id)} title="Renew"><RotateCcw className="h-3.5 w-3.5" /></Button>
        )}
        <Button variant="ghost" size="xs" onClick={() => { if (confirm("Release this number?")) releaseMutation.mutate(n.id); }} title="Delete">
          <Trash2 className="h-3.5 w-3.5 text-red-500" />
        </Button>
      </div>
    ), className: "text-right" },
  ];

  const formatPhone = (num: string) => {
    if (!num) return "—";
    const clean = num.replace(/\D/g, "");
    if (clean.length === 12 && clean.startsWith("91")) {
      return `+91 ${clean.slice(2, 4)} ${clean.slice(4, 8)} ${clean.slice(8)}`;
    }
    if (clean.length === 11 && clean.startsWith("1")) {
      return `+1 (${clean.slice(1, 4)}) ${clean.slice(4, 7)}-${clean.slice(7)}`;
    }
    return num;
  };

  const searchColumns: Column<NumberSearchResult>[] = [
    { key: "number", header: "Number", render: (n) => <span className="font-mono font-medium">{formatPhone(n.number)}</span> },
    { key: "region", header: "Region", render: (n) => <span className="text-gray-700">{n.region || "—"}</span> },
    { key: "monthlyCost", header: "Monthly Cost", render: (n) => (
      <div className="flex flex-col">
        <span className="font-medium text-gray-900">₹{(n.priceWithGst || n.monthlyCost).toFixed(2)}</span>
        <span className="text-xs text-gray-400">incl. 18% GST</span>
      </div>
    )},
    { key: "capabilities", header: "SMS", render: (n) => n.capabilities?.sms ? <CheckCircle className="h-4 w-4 text-green-500" /> : <XCircle className="h-4 w-4 text-red-400" /> },
    { key: "capabilities2", header: "Voice", render: (n) => n.capabilities?.voice ? <CheckCircle className="h-4 w-4 text-green-500" /> : <XCircle className="h-4 w-4 text-red-400" /> },
    { key: "stock", header: "", render: (n) => (
      <Button size="sm" onClick={() => selectForPurchase(n)} disabled={n.stock <= 0}>
        <ShoppingCart className="h-4 w-4 mr-1" /> Buy
      </Button>
    ), className: "text-right" },
  ];

  const walletColumns: Column<any>[] = [
    { key: "createdAt", header: "Date", render: (t) => new Date(t.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) },
    { key: "description", header: "Description", render: (t) => t.description || "—" },
    { key: "amount", header: "Amount", render: (t) => (
      <span className={t.amount > 0 ? "text-green-600" : "text-red-600"}>
        {t.amount > 0 ? "+" : ""}₹{Math.abs(t.amount).toFixed(2)}
      </span>
    )},
    { key: "status", header: "Status", render: (t) => <Badge variant={t.status === "COMPLETED" ? "success" : "warning"} size="sm">{t.status}</Badge> },
  ];

  if (numbersLoading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Phone Numbers</h1>
          <p className="text-sm text-gray-500 mt-1">Manage phone numbers, assign AI agents, and configure call routing</p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" onClick={openBuyModal} disabled={!kycApproved}>
            <Plus className="h-4 w-4 mr-2" /> Buy Phone Number
          </Button>
          <Button variant="ghost" size="sm"><HelpCircle className="h-4 w-4" /></Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>All Numbers ({myNumbers?.length || 0})</CardTitle>
            <div className="flex items-center gap-2">
              <Input
                placeholder="Search numbers..."
                className="w-48 h-8 text-sm"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {!myNumbers || myNumbers.length === 0 ? (
            <EmptyState
              icon={<Phone className="h-12 w-12" />}
              title="No phone numbers yet"
              description="Purchase your first phone number to start routing AI calls"
              action={kycApproved ? { label: "Buy Phone Number", onClick: openBuyModal } : undefined}
            />
          ) : (
            <Table
              columns={columns}
              data={myNumbers}
              getId={(n) => n.id}
              emptyMessage="No numbers found"
            />
          )}
        </CardContent>
      </Card>

      {/* Buy Number Modal */}
      <Dialog open={buyOpen} onOpenChange={(o) => { if (!o) closeBuyModal(); }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Buy Phone Number</DialogTitle>
            <DialogDescription>Search and purchase phone numbers from our telephony providers</DialogDescription>
          </DialogHeader>

          {paymentStep === "search" && (
            <div className="space-y-4">
              <div className="flex items-end gap-3">
                <div className="flex-1">
                  <Select
                    label="Country"
                    value={buyCountry}
                    onValueChange={(v) => { setBuyCountry(v); handleSearchNumbers(v); }}
                    options={countryOptions}
                  />
                </div>
                <Button onClick={() => handleSearchNumbers()} loading={buySearchLoading} variant="outline" size="sm" className="mb-0.5">
                  <RefreshCw className="h-4 w-4 mr-1" /> Refresh
                </Button>
              </div>

              {buySearchLoading ? (
                <div className="flex justify-center py-12"><Spinner size="lg" /></div>
              ) : buyResults.length > 0 ? (
                <div className="mt-2">
                  <p className="text-sm text-gray-500 mb-2">{buyResults.length} numbers available</p>
                  <Table
                    columns={searchColumns}
                    data={buyResults}
                    getId={(n) => n.number}
                    emptyMessage="No numbers found"
                  />
                </div>
              ) : (
                <div className="py-12 text-center">
                  <p className="text-sm text-gray-400">No numbers available for this country</p>
                  <p className="text-xs text-gray-400 mt-1">Try selecting a different country</p>
                </div>
              )}
            </div>
          )}

          {paymentStep === "confirm" && !paymentIntent && (
            <div className="flex justify-center py-8"><Spinner /></div>
          )}

          {paymentStep === "pay" && paymentIntent && stripePromise && (
            <Elements
              stripe={stripePromise}
              options={{ clientSecret: paymentIntent.clientSecret, appearance: { theme: "stripe" } }}
            >
              <div className="space-y-4">
                <div className="rounded-lg bg-gray-50 p-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Number</span>
                    <span className="font-mono font-medium">{selectedNumber?.number}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Region</span>
                    <span className="font-medium text-gray-900">{selectedNumber?.region || "—"}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Provider</span>
                    <span className="capitalize">{selectedNumber?.provider}</span>
                  </div>
                  <div className="border-t border-gray-200 my-2 pt-2 space-y-1">
                    {paymentIntent.breakdown ? (
                      <>
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-500">Base Price</span>
                          <span>₹{paymentIntent.breakdown.base.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-500">Markup (20%)</span>
                          <span>₹{paymentIntent.breakdown.markup.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-500">GST (18%)</span>
                          <span>₹{paymentIntent.breakdown.gst.toFixed(2)}</span>
                        </div>
                      </>
                    ) : null}
                    <div className="flex justify-between text-sm font-semibold border-t border-gray-200 pt-2">
                      <span className="text-gray-900">Total (incl. GST)</span>
                      <span className="text-gray-900">₹{paymentIntent.amount.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
                <CheckoutForm amount={paymentIntent.amount} onSuccess={handlePaymentSuccess} onCancel={closeBuyModal} />
              </div>
            </Elements>
          )}
        </DialogContent>
      </Dialog>

      {/* Assign Agent Modal */}
      <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign AI Agent</DialogTitle>
            <DialogDescription>Link this number to an AI agent for automatic call routing</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Select
              label="Select AI Agent"
              value={assignAgentId}
              onValueChange={setAssignAgentId}
              options={(agents || []).map((a: Agent) => ({ value: a.id, label: a.name }))}
              placeholder="Choose an agent..."
            />
            {(!agents || agents.length === 0) && (
              <p className="text-sm text-amber-600">No agents available. <Link href="/agents" className="underline">Create one</Link></p>
            )}
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setAssignOpen(false)}>Cancel</Button>
              <Button onClick={handleAssign} loading={assignMutation.isPending}>Assign Agent</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

    </div>
  );
}
