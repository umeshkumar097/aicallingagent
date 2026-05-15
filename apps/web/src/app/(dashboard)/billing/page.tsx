"use client";

import * as React from "react";
import {
  CreditCard,
  Building2,
  IndianRupee,
  Shield,
  Check,
  X as XIcon,
  AlertCircle,
  Download,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getSubscription, getPlans, getInvoices } from "@/lib/api";
import { Subscription, Invoice } from "@/types";
import { cn, formatCurrency } from "@/lib/utils";
import { CurrentPlan } from "@/components/billing/current-plan";
import { PlanCard } from "@/components/billing/plan-card";
import { InvoiceList } from "@/components/billing/invoice-list";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { PageLoader } from "@/components/ui/loading";
import { toast } from "sonner";

const plansData = [
  {
    name: "Starter",
    price: 2999,
    description: "Perfect for small teams getting started",
    features: [
      { text: "500 AI calling minutes/month", included: true },
      { text: "1,000 WhatsApp messages/month", included: true },
      { text: "Up to 3 team members", included: true },
      { text: "5,000 leads", included: true },
      { text: "Basic analytics", included: true },
      { text: "Email support", included: true },
      { text: "Custom AI voice cloning", included: false },
      { text: "Priority support", included: false },
      { text: "API access", included: false },
    ],
  },
  {
    name: "Growth",
    price: 7999,
    description: "For growing businesses scaling up",
    isPopular: true,
    features: [
      { text: "2,000 AI calling minutes/month", included: true },
      { text: "5,000 WhatsApp messages/month", included: true },
      { text: "Up to 10 team members", included: true },
      { text: "25,000 leads", included: true },
      { text: "Advanced analytics & reports", included: true },
      { text: "Priority email & chat support", included: true },
      { text: "Custom AI voice cloning", included: true },
      { text: "API access", included: true },
      { text: "Dedicated account manager", included: false },
    ],
  },
  {
    name: "Enterprise",
    price: 19999,
    description: "For large organizations with custom needs",
    features: [
      { text: "10,000 AI calling minutes/month", included: true },
      { text: "Unlimited WhatsApp messages", included: true },
      { text: "Unlimited team members", included: true },
      { text: "Unlimited leads", included: true },
      { text: "Custom analytics & reports", included: true },
      { text: "24/7 priority support", included: true },
      { text: "Custom AI voice cloning", included: true },
      { text: "Full API access", included: true },
      { text: "Dedicated account manager", included: true },
    ],
  },
];

const planComparisonData = [
  { feature: "AI Calling Minutes", starter: "500/mo", growth: "2,000/mo", enterprise: "10,000/mo" },
  { feature: "WhatsApp Messages", starter: "1,000/mo", growth: "5,000/mo", enterprise: "Unlimited" },
  { feature: "Team Members", starter: "3", growth: "10", enterprise: "Unlimited" },
  { feature: "Leads Storage", starter: "5,000", growth: "25,000", enterprise: "Unlimited" },
  { feature: "Analytics", starter: "Basic", growth: "Advanced", enterprise: "Custom" },
  { feature: "API Access", starter: "No", growth: "Yes", enterprise: "Full" },
  { feature: "AI Voice Cloning", starter: "No", growth: "Yes", enterprise: "Custom" },
  { feature: "Support", starter: "Email", growth: "Priority", enterprise: "24/7 Dedicated" },
  { feature: "Account Manager", starter: "No", growth: "No", enterprise: "Yes" },
];

export default function BillingPage() {
  const [showComparison, setShowComparison] = React.useState(false);
  const [gstForm, setGstForm] = React.useState({
    gstin: "",
    businessName: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
  });

  const { data: subscription, isLoading: subLoading } = useQuery({
    queryKey: ["subscription"],
    queryFn: getSubscription,
    select: (res) => res.data as Subscription,
  });

  const { data: plans } = useQuery({
    queryKey: ["plans"],
    queryFn: getPlans,
    select: (res) => res.data || [],
  });

  const { data: invoicesData, isLoading: invLoading } = useQuery({
    queryKey: ["invoices"],
    queryFn: getInvoices,
    select: (res) => res.data as Invoice[],
  });

  const handleUpgrade = () => {
    toast.info("Upgrade flow coming soon");
  };

  const handleGstSave = () => {
    toast.success("GST details saved");
  };

  const handleDownload = (invoice: Invoice) => {
    toast.success(`Downloading ${invoice.invoiceNumber}`);
  };

  const invoices = invoicesData || [];

  const currentPlanType = subscription?.planType || "STARTER";

  React.useEffect(() => {
    if (subscription) {
      setGstForm((prev) => ({
        ...prev,
        gstin: (subscription as any).gstin || "",
        businessName: (subscription as any).businessName || "",
        address: (subscription as any).address || "",
        city: (subscription as any).city || "",
        state: (subscription as any).state || "",
        pincode: (subscription as any).pincode || "",
      }));
    }
  }, [subscription]);

  if (subLoading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Billing & Subscription</h1>
        <p className="text-sm text-gray-500 mt-1">
          Manage your subscription, view invoices, and update billing information
        </p>
      </div>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="plans">Plans</TabsTrigger>
          <TabsTrigger value="invoices">Invoices</TabsTrigger>
          <TabsTrigger value="payment">Payment Info</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              {subscription && (
                <CurrentPlan
                  subscription={subscription}
                  onUpgrade={handleUpgrade}
                />
              )}
            </div>
            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Quick Stats</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Plan</span>
                    <Badge variant="primary" size="sm">
                      {currentPlanType}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Status</span>
                    <Badge
                      variant={subscription?.status === "ACTIVE" ? "success" : "warning"}
                      size="sm"
                    >
                      {subscription?.status || "N/A"}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Total Invoices</span>
                    <span className="text-sm font-medium text-gray-900">{invoices.length}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Pending</span>
                    <span className="text-sm font-medium text-gray-900">
                      {invoices.filter((i) => i.status === "PENDING").length}
                    </span>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Usage This Period</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {subscription && (
                    <>
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-600">AI Minutes</span>
                          <span className="font-medium text-gray-900">
                            {subscription.aiMinutesUsed} / {subscription.aiMinutesLimit}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-gray-200 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-blue-600 transition-all"
                            style={{
                              width: `${Math.min((subscription.aiMinutesUsed / subscription.aiMinutesLimit) * 100, 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-600">WhatsApp Messages</span>
                          <span className="font-medium text-gray-900">
                            {subscription.whatsappMessagesUsed} / {subscription.whatsappMessagesLimit}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-gray-200 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#25D366] transition-all"
                            style={{
                              width: `${Math.min((subscription.whatsappMessagesUsed / subscription.whatsappMessagesLimit) * 100, 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="plans" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-3">
            {plansData.map((plan) => (
              <PlanCard
                key={plan.name}
                name={plan.name}
                price={plan.price}
                description={plan.description}
                features={plan.features}
                isPopular={plan.isPopular}
                isCurrent={plan.name.toUpperCase() === currentPlanType}
                ctaLabel={
                  plan.name.toUpperCase() === currentPlanType
                    ? "Current Plan"
                    : plan.isPopular
                    ? "Upgrade Now"
                    : "Get Started"
                }
                onCTA={handleUpgrade}
              />
            ))}
          </div>

          <Card>
            <CardHeader>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowComparison(!showComparison)}
                className="text-blue-600"
              >
                {showComparison ? (
                  <ChevronUp className="h-4 w-4 mr-1" />
                ) : (
                  <ChevronDown className="h-4 w-4 mr-1" />
                )}
                {showComparison ? "Hide" : "Show"} Plan Comparison
              </Button>
            </CardHeader>
            {showComparison && (
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">Feature</th>
                        <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-gray-500">Starter</th>
                        <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-gray-500">Growth</th>
                        <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-gray-500">Enterprise</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {planComparisonData.map((row) => (
                        <tr key={row.feature} className="hover:bg-gray-50">
                          <td className="px-4 py-3 text-sm font-medium text-gray-900">{row.feature}</td>
                          <td className="px-4 py-3 text-sm text-gray-600 text-center">{row.starter}</td>
                          <td className="px-4 py-3 text-sm text-gray-600 text-center">{row.growth}</td>
                          <td className="px-4 py-3 text-sm text-gray-600 text-center">{row.enterprise}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="invoices" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Billing History</CardTitle>
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4 mr-1" /> Export All
              </Button>
            </CardHeader>
            <CardContent>
              <InvoiceList invoices={invoices} onDownload={handleDownload} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="payment" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>GST Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <Input
                      label="GSTIN"
                      placeholder="22AAAAA0000A1Z5"
                      value={gstForm.gstin}
                      onChange={(e) => setGstForm((p) => ({ ...p, gstin: e.target.value }))}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Input
                      label="Business Name"
                      placeholder="Your Business Pvt Ltd"
                      value={gstForm.businessName}
                      onChange={(e) => setGstForm((p) => ({ ...p, businessName: e.target.value }))}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Input
                      label="Address"
                      placeholder="123, Business Street"
                      value={gstForm.address}
                      onChange={(e) => setGstForm((p) => ({ ...p, address: e.target.value }))}
                    />
                  </div>
                  <Input
                    label="City"
                    placeholder="Mumbai"
                    value={gstForm.city}
                    onChange={(e) => setGstForm((p) => ({ ...p, city: e.target.value }))}
                  />
                  <Input
                    label="State"
                    placeholder="Maharashtra"
                    value={gstForm.state}
                    onChange={(e) => setGstForm((p) => ({ ...p, state: e.target.value }))}
                  />
                  <Input
                    label="Pincode"
                    placeholder="400001"
                    value={gstForm.pincode}
                    onChange={(e) => setGstForm((p) => ({ ...p, pincode: e.target.value }))}
                  />
                </div>
                <Button onClick={handleGstSave}>Save GST Details</Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>UPI Payment Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="rounded-xl bg-blue-50 border border-blue-100 p-4">
                  <div className="flex items-start gap-3">
                    <IndianRupee className="h-5 w-5 text-blue-600 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-blue-900">UPI ID</p>
                      <p className="text-sm text-blue-700 mt-1 font-mono">pay@aiclex</p>
                      <p className="text-xs text-blue-500 mt-1">Scan QR code or use UPI ID for payments</p>
                    </div>
                  </div>
                </div>
                <div className="rounded-xl bg-gray-50 border border-gray-200 p-4 text-center">
                  <div className="mx-auto mb-2 flex h-24 w-24 items-center justify-center rounded-lg border-2 border-dashed border-gray-300 bg-white">
                    <CreditCard className="h-8 w-8 text-gray-400" />
                  </div>
                  <p className="text-xs text-gray-500">QR Code for UPI payments will appear here</p>
                </div>
                <div className="text-sm text-gray-500 space-y-1">
                  <p className="font-medium text-gray-700">Payment Methods Accepted:</p>
                  <p>Google Pay, PhonePe, Paytm, BHIM UPI, Net Banking</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
