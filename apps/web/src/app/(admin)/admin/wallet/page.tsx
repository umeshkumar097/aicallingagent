"use client";

import * as React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getAdminWallets, adminAddWalletFunds } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { PageLoader } from "@/components/ui/loading";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Wallet, Plus, Search, ArrowUpDown } from "lucide-react";

export default function AdminWalletPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [addFundsOpen, setAddFundsOpen] = React.useState(false);
  const [selectedOrg, setSelectedOrg] = React.useState<{ id: string; name: string } | null>(null);
  const [amount, setAmount] = React.useState("");
  const [note, setNote] = React.useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "wallets", page, search],
    queryFn: () => getAdminWallets({ page, limit: 20, search: search || undefined }),
  });

  const addFundsMutation = useMutation({
    mutationFn: (params: { organizationId: string; amount: number; note?: string }) =>
      adminAddWalletFunds(params.organizationId, params.amount, params.note),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "wallets"] });
      toast.success("Funds added successfully");
      setAddFundsOpen(false);
      setSelectedOrg(null);
      setAmount("");
      setNote("");
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || "Failed to add funds"),
  });

  const wallets = data?.data || [];
  const meta = data?.meta || { total: 0, page: 1, totalPages: 1 };

  const openAddFunds = (org: any) => {
    setSelectedOrg({ id: org.organizationId || org.organization?.id, name: org.organization?.name || org.organization?.companyName || "Unknown" });
    setAddFundsOpen(true);
  };

  if (isLoading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Wallet Management</h1>
          <p className="text-sm text-gray-500 mt-1">View and manage organization wallet balances</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>All Wallets ({meta.total})</CardTitle>
            <div className="w-64">
              <Input
                placeholder="Search by organization..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto rounded-lg border border-gray-200">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-500">Organization</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-500">Balance</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-500">Auto-Renew</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-500">Recent Activity</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {wallets.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center text-sm text-gray-500">No wallets found</td>
                  </tr>
                ) : wallets.map((w: any) => (
                  <tr key={w.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">
                      {w.organization?.name || w.organization?.companyName || "—"}
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold text-gray-900">
                      <span className="text-green-600">₹{w.balance.toFixed(2)}</span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={w.autoRenew ? "success" : "default"} size="sm">
                        {w.autoRenew ? "On" : "Off"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500">
                      {w.transactions?.length > 0 ? (
                        <div className="space-y-1">
                          {w.transactions.slice(0, 3).map((t: any, i: number) => (
                            <div key={i} className="flex gap-2">
                              <span className={t.amount > 0 ? "text-green-600" : "text-red-600"}>
                                {t.amount > 0 ? "+" : ""}₹{Math.abs(t.amount).toFixed(0)}
                              </span>
                              <span className="text-gray-400 truncate max-w-[200px]">{t.description || ""}</span>
                            </div>
                          ))}
                        </div>
                      ) : "No transactions"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button size="sm" onClick={() => openAddFunds(w)}>
                        <Plus className="h-4 w-4 mr-1" /> Add Funds
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {meta.totalPages > 1 && (
            <div className="flex items-center justify-between mt-4">
              <p className="text-sm text-gray-500">Page {meta.page} of {meta.totalPages}</p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
                <Button variant="outline" size="sm" disabled={page >= meta.totalPages} onClick={() => setPage(page + 1)}>Next</Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={addFundsOpen} onOpenChange={(o) => { if (!o) { setAddFundsOpen(false); setSelectedOrg(null); }}}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Funds</DialogTitle>
            <DialogDescription>Manually add wallet balance for {selectedOrg?.name}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Input label="Organization" value={selectedOrg?.name || ""} disabled />
            <Input
              label="Amount (₹)"
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              min="1"
              placeholder="1000"
            />
            <Input
              label="Note (optional)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Admin top-up"
            />
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => { setAddFundsOpen(false); setSelectedOrg(null); }}>Cancel</Button>
              <Button
                onClick={() => {
                  if (!selectedOrg || !amount || parseFloat(amount) <= 0) { toast.error("Enter a valid amount"); return; }
                  addFundsMutation.mutate({ organizationId: selectedOrg.id, amount: parseFloat(amount), note: note || undefined });
                }}
                loading={addFundsMutation.isPending}
              >
                <Plus className="h-4 w-4 mr-2" /> Add ₹{parseFloat(amount || "0").toLocaleString()}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
