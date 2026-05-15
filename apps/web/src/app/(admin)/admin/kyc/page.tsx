"use client";

import * as React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { PageLoader } from "@/components/ui/loading";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";
import { ShieldCheck, Search, CheckCircle, XCircle, Eye } from "lucide-react";

export default function AdminKycPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [statusFilter, setStatusFilter] = React.useState<string>("");
  const [selectedKyc, setSelectedKyc] = React.useState<any>(null);
  const [detailOpen, setDetailOpen] = React.useState(false);
  const [reviewNotes, setReviewNotes] = React.useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "kyc", page, statusFilter],
    queryFn: async () => {
      const params: any = { page, limit: 20 };
      if (statusFilter) params.status = statusFilter;
      const { data } = await api.get("/admin/kyc", { params });
      return data;
    },
  });

  const reviewMutation = useMutation({
    mutationFn: async ({ id, status, notes }: { id: string; status: string; notes?: string }) => {
      const { data } = await api.patch(`/admin/kyc/${id}/review`, { status, notes });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "kyc"] });
      toast.success("KYC reviewed successfully");
      setDetailOpen(false);
      setSelectedKyc(null);
      setReviewNotes("");
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || "Review failed"),
  });

  const list = data?.data || [];
  const meta = data?.meta || { total: 0, page: 1, totalPages: 1 };

  const statusBadge = (status: string) => {
    const map: Record<string, { variant: "success" | "warning" | "danger" | "default"; label: string }> = {
      APPROVED: { variant: "success", label: "Approved" },
      PENDING: { variant: "warning", label: "Pending" },
      REJECTED: { variant: "danger", label: "Rejected" },
      NOT_SUBMITTED: { variant: "default", label: "Not Submitted" },
    };
    return <Badge variant={(map[status]?.variant || "default") as any} size="sm">{map[status]?.label || status}</Badge>;
  };

  if (isLoading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">KYC Management</h1>
          <p className="text-sm text-gray-500 mt-1">Review and manage organization KYC submissions</p>
        </div>
        <div className="flex items-center gap-2">
          {["", "PENDING", "APPROVED", "REJECTED"].map((s) => (
            <Button
              key={s}
              size="sm"
              variant={statusFilter === s ? "primary" : "outline"}
              onClick={() => { setStatusFilter(s); setPage(1); }}
            >
              {s || "All"}
            </Button>
          ))}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All KYC Submissions ({meta.total})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto rounded-lg border border-gray-200">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-500">Organization</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-500">Business Name</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-500">Type</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-500">GSTIN</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-500">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-500">Submitted</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {list.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-sm text-gray-500">No KYC submissions found</td>
                  </tr>
                ) : list.map((k: any) => (
                  <tr key={k.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">
                      {k.organization?.name || k.organization?.companyName || "—"}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">{k.businessName}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">{k.businessType}</td>
                    <td className="px-4 py-3 text-sm font-mono text-gray-500">{k.gstin || "—"}</td>
                    <td className="px-4 py-3">{statusBadge(k.status)}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {new Date(k.submittedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="xs" onClick={() => { setSelectedKyc(k); setDetailOpen(true); }} title="View Details">
                          <Eye className="h-4 w-4" />
                        </Button>
                        {k.status === "PENDING" && (
                          <>
                            <Button variant="ghost" size="xs" onClick={() => reviewMutation.mutate({ id: k.id, status: "APPROVED" })} title="Approve" className="text-green-600">
                              <CheckCircle className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="xs" onClick={() => reviewMutation.mutate({ id: k.id, status: "REJECTED" })} title="Reject" className="text-red-600">
                              <XCircle className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                      </div>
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

      <Dialog open={detailOpen} onOpenChange={(o) => { if (!o) { setDetailOpen(false); setSelectedKyc(null); setReviewNotes(""); }}}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>KYC Details</DialogTitle>
            <DialogDescription>Review business information and documents</DialogDescription>
          </DialogHeader>
          {selectedKyc && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-gray-500">Organization</p>
                  <p className="font-medium">{selectedKyc.organization?.name || "—"}</p>
                </div>
                <div>
                  <p className="text-gray-500">Status</p>
                  <div>{statusBadge(selectedKyc.status)}</div>
                </div>
                <div>
                  <p className="text-gray-500">Business Name</p>
                  <p className="font-medium">{selectedKyc.businessName}</p>
                </div>
                <div>
                  <p className="text-gray-500">Business Type</p>
                  <p className="font-medium">{selectedKyc.businessType}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-gray-500">Address</p>
                  <p className="font-medium">{selectedKyc.address}, {selectedKyc.city}, {selectedKyc.state} - {selectedKyc.pincode}</p>
                </div>
                <div>
                  <p className="text-gray-500">GSTIN</p>
                  <p className="font-mono font-medium">{selectedKyc.gstin || "—"}</p>
                </div>
                <div>
                  <p className="text-gray-500">PAN</p>
                  <p className="font-mono font-medium">{selectedKyc.pan || "—"}</p>
                </div>
              </div>

              {selectedKyc.documentUrl && (
                <div>
                  <p className="text-sm text-gray-500 mb-1">GST Certificate</p>
                  <a href={selectedKyc.documentUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline text-sm">
                    View Document
                  </a>
                </div>
              )}
              {selectedKyc.businessDocumentUrl && (
                <div>
                  <p className="text-sm text-gray-500 mb-1">Business Certificate (COI/Udyam/MSME)</p>
                  <a href={selectedKyc.businessDocumentUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline text-sm">
                    View Document
                  </a>
                </div>
              )}

              {selectedKyc.status === "PENDING" && (
                <div className="space-y-3 pt-2 border-t">
                  <Input
                    label="Review Notes (optional)"
                    value={reviewNotes}
                    onChange={(e) => setReviewNotes(e.target.value)}
                    placeholder="Add notes..."
                  />
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="outline"
                      onClick={() => reviewMutation.mutate({ id: selectedKyc.id, status: "REJECTED", notes: reviewNotes || undefined })}
                      loading={reviewMutation.isPending}
                    >
                      <XCircle className="h-4 w-4 mr-1" /> Reject
                    </Button>
                    <Button
                      onClick={() => reviewMutation.mutate({ id: selectedKyc.id, status: "APPROVED", notes: reviewNotes || undefined })}
                      loading={reviewMutation.isPending}
                    >
                      <CheckCircle className="h-4 w-4 mr-1" /> Approve
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
