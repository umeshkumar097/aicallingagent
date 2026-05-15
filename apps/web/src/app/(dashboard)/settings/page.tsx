"use client";

import * as React from "react";
import {
  User,
  Building2,
  MessageCircle,
  Phone,
  Bell,
  Globe,
  Clock,
  AlertTriangle,
  Save,
  Eye,
  EyeOff,
  Loader2,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getMe } from "@/lib/api";
import { useAuthStore } from "@/store";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { PageLoader } from "@/components/ui/loading";
import { toast } from "sonner";

const languageOptions = [
  { value: "en", label: "English" },
  { value: "hi", label: "Hindi" },
];

const timezoneOptions = [
  { value: "Asia/Kolkata", label: "India (IST, +05:30)" },
  { value: "Asia/Dubai", label: "Dubai (GST, +04:00)" },
  { value: "Asia/Singapore", label: "Singapore (SGT, +08:00)" },
  { value: "America/New_York", label: "New York (EST, -05:00)" },
  { value: "Europe/London", label: "London (GMT, +00:00)" },
];

const callingProviderOptions = [
  { value: "twilio", label: "Twilio" },
  { value: "exotel", label: "Exotel" },
  { value: "plivo", label: "Plivo" },
  { value: "knowlarity", label: "Knowlarity" },
  { value: "custom", label: "Custom SIP" },
];

export default function SettingsPage() {
  const { user, setUser } = useAuthStore();

  const { isLoading } = useQuery({
    queryKey: ["me"],
    queryFn: getMe,
    enabled: false,
  });

  const [profile, setProfile] = React.useState({
    name: user?.name || "",
    email: user?.email || "",
    phone: user?.phone || "",
  });

  const [org, setOrg] = React.useState({
    companyName: "",
    address: "",
    city: "",
    state: "",
    gstin: "",
  });

  const [whatsapp, setWhatsapp] = React.useState({
    businessPhone: "",
    wabaId: "",
    apiKey: "",
    webhookUrl: "",
  });

  const [calling, setCalling] = React.useState({
    provider: "twilio",
    accountSid: "",
    authToken: "",
    twilioNumber: "",
  });

  const [notifications, setNotifications] = React.useState({
    emailAlerts: true,
    smsAlerts: false,
    callNotifications: true,
    whatsappNotifications: true,
    weeklyReport: true,
    monthlyReport: false,
  });

  const [language, setLanguage] = React.useState("en");
  const [timezone, setTimezone] = React.useState("Asia/Kolkata");
  const [showTokens, setShowTokens] = React.useState<Record<string, boolean>>({});

  const toggleShow = (key: string) => {
    setShowTokens((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const maskValue = (val: string, show: boolean) => {
    if (show || !val) return val;
    return val.slice(0, 4) + "••••" + val.slice(-4);
  };

  const handleProfileSave = () => {
    toast.success("Profile updated successfully");
  };

  const handleOrgSave = () => {
    toast.success("Organization details saved");
  };

  const handleWhatsappSave = () => {
    toast.success("WhatsApp configuration saved");
  };

  const handleCallingSave = () => {
    toast.success("Calling provider configuration saved");
  };

  const handleNotificationSave = () => {
    toast.success("Notification preferences saved");
  };

  const handleDeleteAccount = () => {
    toast.error("Account deletion - confirmation required");
  };

  if (isLoading) return <PageLoader />;

  const activeMemberCount = (section: string) => {
    const counts: Record<string, number> = {
      notification: Object.values(notifications).filter(Boolean).length,
    };
    return counts[section] || 0;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-sm text-gray-500 mt-1">
          Manage your account, organization, and integrations
        </p>
      </div>

      <Tabs defaultValue="profile">
        <TabsList className="flex-wrap">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="organization">Organization</TabsTrigger>
          <TabsTrigger value="whatsapp">WhatsApp</TabsTrigger>
          <TabsTrigger value="calling">Calling</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="preferences">Preferences</TabsTrigger>
          <TabsTrigger value="danger" className="text-red-600">
            Danger Zone
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Profile Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center gap-4">
                <Avatar name={profile.name || user?.name} size="xl" />
                <div>
                  <Button variant="outline" size="sm">
                    Change Photo
                  </Button>
                  <p className="text-xs text-gray-500 mt-1">JPG, PNG or GIF. Max 2MB.</p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Full Name"
                  placeholder="Your name"
                  value={profile.name}
                  onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                />
                <Input
                  label="Email Address"
                  type="email"
                  placeholder="email@company.com"
                  value={profile.email}
                  onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))}
                />
                <Input
                  label="Phone Number"
                  showPhonePrefix
                  placeholder="9876543210"
                  value={profile.phone}
                  onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
                />
                <Input
                  label="Role"
                  value={user?.role || ""}
                  disabled
                />
              </div>

              <Button onClick={handleProfileSave}>
                <Save className="h-4 w-4 mr-2" /> Save Changes
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="organization" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Organization Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Company Name"
                  placeholder="Your Company Pvt Ltd"
                  value={org.companyName}
                  onChange={(e) => setOrg((p) => ({ ...p, companyName: e.target.value }))}
                />
                <Input
                  label="GSTIN"
                  placeholder="22AAAAA0000A1Z5"
                  value={org.gstin}
                  onChange={(e) => setOrg((p) => ({ ...p, gstin: e.target.value }))}
                />
                <div className="sm:col-span-2">
                  <Input
                    label="Address"
                    placeholder="123, Business Street, Area"
                    value={org.address}
                    onChange={(e) => setOrg((p) => ({ ...p, address: e.target.value }))}
                  />
                </div>
                <Input
                  label="City"
                  placeholder="Mumbai"
                  value={org.city}
                  onChange={(e) => setOrg((p) => ({ ...p, city: e.target.value }))}
                />
                <Input
                  label="State"
                  placeholder="Maharashtra"
                  value={org.state}
                  onChange={(e) => setOrg((p) => ({ ...p, state: e.target.value }))}
                />
              </div>

              <Button onClick={handleOrgSave}>
                <Save className="h-4 w-4 mr-2" /> Save Organization Details
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="whatsapp" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-green-50 p-2">
                  <MessageCircle className="h-5 w-5 text-[#25D366]" />
                </div>
                <div>
                  <CardTitle>WhatsApp Business Integration</CardTitle>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-gray-500">
                Configure your WhatsApp Business API integration to send and receive messages.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Business Phone Number"
                  showPhonePrefix
                  placeholder="9876543210"
                  value={whatsapp.businessPhone}
                  onChange={(e) => setWhatsapp((p) => ({ ...p, businessPhone: e.target.value }))}
                />
                <Input
                  label="WABA ID"
                  placeholder="WhatsApp Business Account ID"
                  value={whatsapp.wabaId}
                  onChange={(e) => setWhatsapp((p) => ({ ...p, wabaId: e.target.value }))}
                />
                <div className="relative">
                  <Input
                    label="API Key"
                    type={showTokens["wa-key"] ? "text" : "password"}
                    placeholder="Enter your WhatsApp API key"
                    value={maskValue(whatsapp.apiKey, showTokens["wa-key"])}
                    onChange={(e) => setWhatsapp((p) => ({ ...p, apiKey: e.target.value }))}
                  />
                  <button
                    type="button"
                    onClick={() => toggleShow("wa-key")}
                    className="absolute right-3 top-[38px] text-gray-400 hover:text-gray-600"
                  >
                    {showTokens["wa-key"] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <Input
                  label="Webhook URL"
                  placeholder="https://your-server.com/webhook/whatsapp"
                  value={whatsapp.webhookUrl}
                  onChange={(e) => setWhatsapp((p) => ({ ...p, webhookUrl: e.target.value }))}
                />
              </div>

              <div className="rounded-lg bg-blue-50 border border-blue-100 p-3">
                <p className="text-xs text-blue-700">
                  <strong>Need help?</strong> Follow our guide to set up WhatsApp Business API or contact support.
                </p>
              </div>

              <Button onClick={handleWhatsappSave}>
                <Save className="h-4 w-4 mr-2" /> Save WhatsApp Config
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="calling" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-blue-50 p-2">
                  <Phone className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <CardTitle>Calling Provider Configuration</CardTitle>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-gray-500">
                Configure your telephony provider for AI-powered calling.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  label="Provider"
                  value={calling.provider}
                  onValueChange={(v) => setCalling((p) => ({ ...p, provider: v }))}
                  options={callingProviderOptions}
                />
                <Input
                  label="Twilio/Provider Number"
                  placeholder="+1234567890"
                  value={calling.twilioNumber}
                  onChange={(e) => setCalling((p) => ({ ...p, twilioNumber: e.target.value }))}
                />
                <div className="relative">
                  <Input
                    label="Account SID"
                    type={showTokens["acc-sid"] ? "text" : "password"}
                    placeholder="ACxxxxxxxxxxxxxxxx"
                    value={maskValue(calling.accountSid, showTokens["acc-sid"])}
                    onChange={(e) => setCalling((p) => ({ ...p, accountSid: e.target.value }))}
                  />
                  <button
                    type="button"
                    onClick={() => toggleShow("acc-sid")}
                    className="absolute right-3 top-[38px] text-gray-400 hover:text-gray-600"
                  >
                    {showTokens["acc-sid"] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <div className="relative">
                  <Input
                    label="Auth Token"
                    type={showTokens["auth-tok"] ? "text" : "password"}
                    placeholder="••••••••••••••••"
                    value={maskValue(calling.authToken, showTokens["auth-tok"])}
                    onChange={(e) => setCalling((p) => ({ ...p, authToken: e.target.value }))}
                  />
                  <button
                    type="button"
                    onClick={() => toggleShow("auth-tok")}
                    className="absolute right-3 top-[38px] text-gray-400 hover:text-gray-600"
                  >
                    {showTokens["auth-tok"] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <Button onClick={handleCallingSave}>
                <Save className="h-4 w-4 mr-2" /> Save Calling Config
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Notification Preferences</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {[
                  { key: "emailAlerts", label: "Email Alerts", desc: "Receive email notifications for important updates" },
                  { key: "smsAlerts", label: "SMS Alerts", desc: "Get SMS notifications on your phone" },
                  { key: "callNotifications", label: "Call Notifications", desc: "Notify when AI calls are completed or failed" },
                  { key: "whatsappNotifications", label: "WhatsApp Notifications", desc: "Get notified for new WhatsApp messages" },
                  { key: "weeklyReport", label: "Weekly Report", desc: "Receive a weekly performance summary every Monday" },
                  { key: "monthlyReport", label: "Monthly Report", desc: "Receive a detailed monthly performance report" },
                ].map((item) => (
                  <div key={item.key} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
                    <div>
                      <p className="text-sm font-medium text-gray-900">{item.label}</p>
                      <p className="text-xs text-gray-500">{item.desc}</p>
                    </div>
                    <label className="relative inline-flex cursor-pointer items-center">
                      <input
                        type="checkbox"
                        checked={(notifications as any)[item.key]}
                        onChange={() =>
                          setNotifications((prev) => ({
                            ...prev,
                            [item.key]: !(prev as any)[item.key],
                          }))
                        }
                        className="peer sr-only"
                      />
                      <div className="h-6 w-11 rounded-full bg-gray-200 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all peer-checked:bg-blue-600 peer-checked:after:translate-x-full peer-checked:after:border-white" />
                    </label>
                  </div>
                ))}
              </div>

              <div className="mt-6">
                <Button onClick={handleNotificationSave}>
                  <Save className="h-4 w-4 mr-2" /> Save Preferences
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="preferences" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Language & Region</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  label="Language"
                  value={language}
                  onValueChange={setLanguage}
                  options={languageOptions}
                />
                <Select
                  label="Timezone"
                  value={timezone}
                  onValueChange={setTimezone}
                  options={timezoneOptions}
                />
              </div>
              <div className="rounded-lg bg-gray-50 border border-gray-200 p-3">
                <p className="text-xs text-gray-600">
                  Current timezone: <strong>Asia/Kolkata (IST, UTC+5:30)</strong>
                  <br />
                  Current time: <strong>{new Date().toLocaleString("en-IN", { timeZone: timezone })}</strong>
                </p>
              </div>
              <Button onClick={() => toast.success("Preferences saved")}>
                <Save className="h-4 w-4 mr-2" /> Save Preferences
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="danger" className="space-y-6">
          <Card className="border-red-200">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-red-50 p-2">
                  <AlertTriangle className="h-5 w-5 text-red-600" />
                </div>
                <CardTitle className="text-red-600">Danger Zone</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-gray-600">
                Once you delete your account, there is no going back. Please be certain.
              </p>
              <div className="rounded-lg border border-red-200 bg-red-50 p-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-red-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-red-900">Delete Account</p>
                    <p className="text-sm text-red-700 mt-1">
                      This will permanently delete your account, organization data, leads, calls, and all associated data.
                    </p>
                    <Button
                      variant="danger"
                      size="sm"
                      className="mt-3"
                      onClick={handleDeleteAccount}
                    >
                      Delete My Account
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
