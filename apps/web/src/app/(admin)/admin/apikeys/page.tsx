"use client";

import * as React from "react";
import {
  Key,
  Plus,
  Copy,
  Eye,
  EyeOff,
  Trash2,
  Search,
  Clock,
  Shield,
  Check,
  X as XIcon,
} from "lucide-react";
import { cn, formatDate } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Table, type Column } from "@/components/ui/table";
import { StatCard } from "@/components/shared/stat-card";
import { PageLoader } from "@/components/ui/loading";
import { toast } from "sonner";

interface ApiKey {
  id: string;
  name: string;
  key: string;
  maskedKey: string;
  permissions: string[];
  createdBy: string;
  createdAt: string;
  lastUsedAt: string | null;
  expiresAt: string | null;
  isActive: boolean;
  usageCount: number;
}

const permissionOptions = [
  { value: "read:leads", label: "Read Leads" },
  { value: "write:leads", label: "Write Leads" },
  { value: "read:calls", label: "Read Calls" },
  { value: "write:calls", label: "Initiate Calls" },
  { value: "read:whatsapp", label: "Read WhatsApp" },
  { value: "write:whatsapp", label: "Send WhatsApp" },
  { value: "read:analytics", label: "Read Analytics" },
  { value: "admin:all", label: "Admin: All" },
];

const mockApiKeys: ApiKey[] = [
  {
    id: "1", name: "Production API Key", key: "sk_live_aiclex_abc123def456ghi789jkl", maskedKey: "sk_live_aiclex_abc1••••••••jkl",
    permissions: ["read:leads", "write:leads", "read:calls", "write:calls", "read:whatsapp", "write:whatsapp", "read:analytics"],
    createdBy: "Admin User", createdAt: "2026-01-15T10:00:00Z", lastUsedAt: "2026-05-13T14:30:00Z",
    expiresAt: null, isActive: true, usageCount: 15420,
  },
  {
    id: "2", name: "Staging API Key", key: "sk_test_aiclex_mno123pqr456stu789vwx", maskedKey: "sk_test_aiclex_mno1••••••••vwx",
    permissions: ["read:leads", "read:calls", "read:whatsapp", "read:analytics"],
    createdBy: "Admin User", createdAt: "2026-02-20T08:00:00Z", lastUsedAt: "2026-05-12T09:15:00Z",
    expiresAt: "2026-12-31T23:59:59Z", isActive: true, usageCount: 3210,
  },
  {
    id: "3", name: "Webhook Integration", key: "sk_live_aiclex_abc123def456ghi789aaa", maskedKey: "sk_live_aiclex_abc1••••••••aaa",
    permissions: ["read:leads", "write:leads"],
    createdBy: "Rahul Sharma", createdAt: "2026-03-01T12:00:00Z", lastUsedAt: "2026-05-13T16:45:00Z",
    expiresAt: "2026-06-01T00:00:00Z", isActive: true, usageCount: 890,
  },
  {
    id: "4", name: "Old Integration Key", key: "sk_live_aiclex_old123key456old789", maskedKey: "sk_live_aiclex_old1••••••••789",
    permissions: ["read:leads", "read:calls"],
    createdBy: "Admin User", createdAt: "2025-08-10T10:00:00Z", lastUsedAt: "2026-04-01T11:00:00Z",
    expiresAt: null, isActive: false, usageCount: 45200,
  },
];

export default function ApiKeysPage() {
  const [showCreateModal, setShowCreateModal] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const [newKeyData, setNewKeyData] = React.useState({ name: "", permissions: [] as string[] });
  const [revealedKeys, setRevealedKeys] = React.useState<Record<string, boolean>>({});

  const filteredKeys = mockApiKeys.filter((k) =>
    !search || k.name.toLowerCase().includes(search.toLowerCase()) || k.maskedKey.includes(search),
  );

  const handleCopy = (key: string) => {
    navigator.clipboard.writeText(key);
    toast.success("API key copied to clipboard");
  };

  const handleRevoke = (key: ApiKey) => {
    toast.error(`Revoked key: ${key.name}`);
  };

  const handleCreate = () => {
    if (!newKeyData.name) {
      toast.error("Key name is required");
      return;
    }
    toast.success(`API key "${newKeyData.name}" created`);
    setShowCreateModal(false);
    setNewKeyData({ name: "", permissions: [] });
  };

  const totalKeys = mockApiKeys.length;
  const activeKeys = mockApiKeys.filter((k) => k.isActive).length;
  const totalUsage = mockApiKeys.reduce((s, k) => s + k.usageCount, 0);

  const columns: Column<ApiKey>[] = [
    {
      key: "name",
      header: "Name",
      render: (key) => (
        <div className="flex items-center gap-2">
          <div className={cn(
            "rounded-lg p-1.5",
            key.isActive ? "bg-blue-50" : "bg-gray-100",
          )}>
            <Key className={cn("h-4 w-4", key.isActive ? "text-blue-600" : "text-gray-400")} />
          </div>
          <div>
            <p className="text-sm font-medium text-gray-900">{key.name}</p>
            <p className="text-xs font-mono text-gray-500">{key.maskedKey}</p>
          </div>
        </div>
      ),
    },
    {
      key: "permissions",
      header: "Permissions",
      render: (key) => (
        <div className="flex flex-wrap gap-1 max-w-xs">
          {key.permissions.slice(0, 3).map((p) => (
            <Badge key={p} variant="default" size="sm">{p}</Badge>
          ))}
          {key.permissions.length > 3 && (
            <Badge variant="default" size="sm">+{key.permissions.length - 3}</Badge>
          )}
        </div>
      ),
    },
    {
      key: "usage",
      header: "Usage",
      render: (key) => (
        <span className="text-sm text-gray-700">{key.usageCount.toLocaleString()}</span>
      ),
    },
    {
      key: "lastUsed",
      header: "Last Used",
      render: (key) => (
        <span className="text-sm text-gray-500">
          {key.lastUsedAt ? formatDate(key.lastUsedAt, "relative") : "Never"}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (key) => (
        <Badge variant={key.isActive ? "success" : "default"} size="sm">
          {key.isActive ? "Active" : "Revoked"}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (key) => (
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="xs"
            onClick={() => {
              setRevealedKeys((prev) => ({ ...prev, [key.id]: !prev[key.id] }));
            }}
          >
            {revealedKeys[key.id] ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          </Button>
          <Button variant="ghost" size="xs" onClick={() => handleCopy(key.key)}>
            <Copy className="h-3.5 w-3.5" />
          </Button>
          {key.isActive && (
            <Button variant="ghost" size="xs" onClick={() => handleRevoke(key)}>
              <Trash2 className="h-3.5 w-3.5 text-red-500" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">API Keys</h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage API keys for programmatic access to the platform
          </p>
        </div>
        <Button onClick={() => setShowCreateModal(true)}>
          <Plus className="h-4 w-4 mr-2" /> Create API Key
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={<Key className="h-5 w-5" />}
          label="Total API Keys"
          value={totalKeys}
        />
        <StatCard
          icon={<Shield className="h-5 w-5" />}
          label="Active Keys"
          value={activeKeys}
          trend={{ value: 1, isUp: true }}
        />
        <StatCard
          icon={<Clock className="h-5 w-5" />}
          label="Total Requests"
          value={totalUsage.toLocaleString()}
          trend={{ value: 23, isUp: true }}
        />
        <StatCard
          icon={<Check className="h-5 w-5" />}
          label="Revoked Keys"
          value={totalKeys - activeKeys}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All API Keys</CardTitle>
          <div className="flex items-center gap-2">
            <Input
              placeholder="Search keys..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="max-w-xs"
            />
          </div>
        </CardHeader>
        <CardContent>
          <Table
            columns={columns}
            data={filteredKeys}
            getId={(k) => k.id}
            emptyMessage="No API keys found"
          />
        </CardContent>
      </Card>

      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create API Key</DialogTitle>
            <DialogDescription>
              Generate a new API key for programmatic access.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <Input
              label="Key Name *"
              placeholder="e.g., Production Integration"
              value={newKeyData.name}
              onChange={(e) => setNewKeyData((p) => ({ ...p, name: e.target.value }))}
            />

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">Permissions</label>
              <div className="grid grid-cols-2 gap-2">
                {permissionOptions.map((perm) => {
                  const isSelected = newKeyData.permissions.includes(perm.value);
                  return (
                    <label
                      key={perm.value}
                      className={cn(
                        "flex items-center gap-2 rounded-lg border px-3 py-2 cursor-pointer transition-colors",
                        isSelected
                          ? "border-blue-500 bg-blue-50"
                          : "border-gray-200 hover:border-gray-300",
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => {
                          setNewKeyData((p) => ({
                            ...p,
                            permissions: isSelected
                              ? p.permissions.filter((v) => v !== perm.value)
                              : [...p.permissions, perm.value],
                          }));
                        }}
                        className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700">{perm.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button variant="outline" onClick={() => setShowCreateModal(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreate}>
                <Plus className="h-4 w-4 mr-2" /> Generate Key
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
