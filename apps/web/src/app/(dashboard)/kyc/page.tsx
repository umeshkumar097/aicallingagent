"use client";

import * as React from "react";
import { ShieldCheck, ShieldAlert, Clock, RotateCcw, FileText, Building2, MapPin, Hash, CreditCard, ShoppingCart, Upload, CheckCircle, AlertCircle } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getKycStatus, submitKyc, getKycHistory } from "@/lib/api";
import { KycDocument } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { PageLoader } from "@/components/ui/loading";
import { toast } from "sonner";
import Link from "next/link";

const businessTypeOptions = [
  { value: "SOLE_PROPRIETORSHIP", label: "Sole Proprietorship" },
  { value: "PARTNERSHIP", label: "Partnership" },
  { value: "PRIVATE_LIMITED", label: "Private Limited" },
  { value: "PUBLIC_LIMITED", label: "Public Limited" },
  { value: "LLP", label: "LLP" },
  { value: "RESELLER", label: "Reseller" },
];

const stateOptions = [
  { value: "AP", label: "Andhra Pradesh" }, { value: "AR", label: "Arunachal Pradesh" },
  { value: "AS", label: "Assam" }, { value: "BR", label: "Bihar" },
  { value: "CG", label: "Chhattisgarh" }, { value: "GA", label: "Goa" },
  { value: "GJ", label: "Gujarat" }, { value: "HR", label: "Haryana" },
  { value: "HP", label: "Himachal Pradesh" }, { value: "JK", label: "Jammu & Kashmir" },
  { value: "JH", label: "Jharkhand" }, { value: "KA", label: "Karnataka" },
  { value: "KL", label: "Kerala" }, { value: "MP", label: "Madhya Pradesh" },
  { value: "MH", label: "Maharashtra" }, { value: "MN", label: "Manipur" },
  { value: "ML", label: "Meghalaya" }, { value: "MZ", label: "Mizoram" },
  { value: "NL", label: "Nagaland" }, { value: "OD", label: "Odisha" },
  { value: "PB", label: "Punjab" }, { value: "RJ", label: "Rajasthan" },
  { value: "SK", label: "Sikkim" }, { value: "TN", label: "Tamil Nadu" },
  { value: "TS", label: "Telangana" }, { value: "TR", label: "Tripura" },
  { value: "UP", label: "Uttar Pradesh" }, { value: "UK", label: "Uttarakhand" },
  { value: "WB", label: "West Bengal" },
];

const statusConfig: Record<string, { label: string; variant: "success" | "warning" | "danger" | "default"; icon: React.ReactNode }> = {
  APPROVED: { label: "Approved", variant: "success", icon: <ShieldCheck className="h-5 w-5" /> },
  PENDING: { label: "Under Review", variant: "warning", icon: <Clock className="h-5 w-5" /> },
  REJECTED: { label: "Rejected", variant: "danger", icon: <ShieldAlert className="h-5 w-5" /> },
  NOT_SUBMITTED: { label: "Not Submitted", variant: "default", icon: <FileText className="h-5 w-5" /> },
};

export default function KycPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = React.useState(false);
  const [uploadingGst, setUploadingGst] = React.useState(false);
  const [uploadingBusiness, setUploadingBusiness] = React.useState(false);
  const [form, setForm] = React.useState({
    businessName: "", businessType: "SOLE_PROPRIETORSHIP",
    address: "", city: "", state: "", pincode: "",
    gstin: "", pan: "", documentUrl: "", businessDocumentUrl: "",
  });

  const { data: statusData, isLoading: statusLoading } = useQuery({
    queryKey: ["kyc-status"],
    queryFn: () => getKycStatus(),
  });

  const { data: historyData, isLoading: historyLoading } = useQuery({
    queryKey: ["kyc-history"],
    queryFn: () => getKycHistory(),
  });

  const submitMutation = useMutation({
    mutationFn: (payload: typeof form) => submitKyc(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["kyc-status"] });
      queryClient.invalidateQueries({ queryKey: ["kyc-history"] });
      toast.success("KYC submitted successfully");
      setShowForm(false);
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || "Failed to submit KYC"),
  });

  if (statusLoading) return <PageLoader />;

  const kyc: KycDocument | null = statusData?.kyc || null;
  const status: string = statusData?.status || "NOT_SUBMITTED";
  const config = statusConfig[status];
  const history: KycDocument[] = Array.isArray(historyData) ? historyData : [];

  const [validationGst, setValidationGst] = React.useState<{ loading: boolean; result?: any }>({ loading: false });
  const [validationBusiness, setValidationBusiness] = React.useState<{ loading: boolean; result?: any }>({ loading: false });

  const validateDoc = async (file: File, expectedType: 'gst' | 'business', setter: any) => {
    setter({ loading: true, result: undefined });
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('expectedType', expectedType);
      formData.append('businessName', form.businessName);
      const { data } = await (await import('@/lib/api')).default.post('/kyc/validate-document', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setter({ loading: false, result: data });
      if (!data.isValidDocument) {
        toast.error(data.issues?.[0] || 'Document validation failed');
      } else if (!data.matchesSubmittedName) {
        toast.warning(`Document name "${data.extractedBusinessName}" doesn't match "${form.businessName}"`);
      } else {
        toast.success(`${expectedType === 'gst' ? 'GST' : 'Business'} document validated`);
      }
      return data;
    } catch (err: any) {
      setter({ loading: false, result: undefined });
      toast.error(err?.response?.data?.message || 'Validation failed');
      return null;
    }
  };

  const uploadFile = async (file: File, field: 'documentUrl' | 'businessDocumentUrl') => {
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await (await import('@/lib/api')).default.post('/kyc/upload-document', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    setForm((prev) => ({ ...prev, [field]: data.url }));
  };

  const handleGstUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingGst(true);
    try {
      await uploadFile(file, 'documentUrl');
      await validateDoc(file, 'gst', setValidationGst);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Upload failed');
    } finally {
      setUploadingGst(false);
    }
  };

  const handleBusinessUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingBusiness(true);
    try {
      await uploadFile(file, 'businessDocumentUrl');
      await validateDoc(file, 'business', setValidationBusiness);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Upload failed');
    } finally {
      setUploadingBusiness(false);
    }
  };

  const handleSubmit = () => {
    if (!form.businessName.trim()) { toast.error("Business name is required"); return; }
    if (!form.address.trim()) { toast.error("Address is required"); return; }
    if (!form.city.trim()) { toast.error("City is required"); return; }
    if (!form.state) { toast.error("State is required"); return; }
    if (!form.pincode.trim()) { toast.error("Pincode is required"); return; }
    if (!form.documentUrl) { toast.error("Please upload GST certificate"); return; }
    if (!form.businessDocumentUrl) { toast.error("Please upload business certificate (COI/Udyam/MSME)"); return; }
    submitMutation.mutate(form);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">India Number KYC</h1>
          <p className="text-sm text-gray-500 mt-1">
            TRAI-mandated KYC compliance for purchasing Indian phone numbers via Plivo
          </p>
        </div>
        {status === "NOT_SUBMITTED" || status === "REJECTED" ? (
          <Button onClick={() => setShowForm(!showForm)}>
            {showForm ? "Cancel" : status === "REJECTED" ? "Resubmit KYC" : "Submit KYC"}
          </Button>
        ) : null}
      </div>

      <Card>
        <CardContent className="p-6">
          <div className="flex items-center gap-4">
            <div className={`flex h-14 w-14 items-center justify-center rounded-full ${
              status === "APPROVED" ? "bg-green-100 text-green-600" :
              status === "PENDING" ? "bg-yellow-100 text-yellow-600" :
              status === "REJECTED" ? "bg-red-100 text-red-600" :
              "bg-gray-100 text-gray-400"
            }`}>
              {config.icon}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h2 className="text-lg font-semibold text-gray-900">KYC Status</h2>
                <Badge variant={config.variant}>{config.label}</Badge>
              </div>
              {kyc && (
                <p className="text-sm text-gray-500">
                  Submitted on {new Date(kyc.submittedAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
                  {kyc.reviewedAt && ` • Reviewed on ${new Date(kyc.reviewedAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}`}
                </p>
              )}
              {kyc?.notes && (
                <p className="text-sm text-red-600 mt-1">Reason: {kyc.notes}</p>
              )}
              {status === "APPROVED" && (
                <div className="mt-3">
                  <Link href="/phone-numbers">
                    <Button size="sm"><ShoppingCart className="h-4 w-4 mr-2" />Buy Phone Numbers</Button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {(status === "NOT_SUBMITTED" || status === "REJECTED") && showForm && (
        <Card>
          <CardHeader>
            <CardTitle>{status === "REJECTED" ? "Resubmit KYC Application" : "KYC Application"}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <p className="text-sm text-gray-500">
                Both Business Registration Certificate (COI/Udyam) <strong>and</strong> GST Certificate are required. Name must match across all documents.
              </p>
              <div className="grid grid-cols-2 gap-4">
                <Input label="Business Name *" value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} placeholder="Aiclex Business OS Pvt Ltd" />
                <Select label="Business Type" value={form.businessType} onValueChange={(v) => setForm({ ...form, businessType: v })} options={businessTypeOptions} />
              </div>
              <Input label="Address *" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="123, Business District, Main Road" />
              <div className="grid grid-cols-3 gap-4">
                <Input label="City *" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Mumbai" />
                <Select label="State *" value={form.state} onValueChange={(v) => setForm({ ...form, state: v })} options={stateOptions} />
                <Input label="Pincode *" value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} placeholder="400001" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Input label="GSTIN" value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value })} placeholder="27AABCU9603R1ZX" />
                <Input label="PAN" value={form.pan} onChange={(e) => setForm({ ...form, pan: e.target.value })} placeholder="AABCU9603R" />
              </div>
              <div className="space-y-3">
                <div className="rounded-lg border border-gray-200 p-4">
                  <p className="text-sm font-medium text-gray-700 mb-2">1. GST Certificate *</p>
                  <div className="flex items-center gap-3">
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={handleGstUpload}
                      className="block w-full text-sm text-gray-500 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                      disabled={uploadingGst}
                    />
                    {uploadingGst && <span className="text-sm text-blue-600">Uploading...</span>}
                  </div>
                  {form.documentUrl && (
                    <div className="flex items-center gap-2 text-sm mt-2">
                      {validationGst.result?.isValidDocument === false ? (
                        <AlertCircle className="h-4 w-4 text-red-500" />
                      ) : validationGst.result?.isValidDocument ? (
                        <CheckCircle className="h-4 w-4 text-green-500" />
                      ) : null}
                      <span className={validationGst.result?.isValidDocument ? "text-green-600" : "text-gray-600"}>
                        {validationGst.loading ? "Validating..." : validationGst.result?.isValidDocument ? "Validated" : "Uploaded"}
                      </span>
                      {validationGst.result?.issues?.map((issue: string, i: number) => (
                        <span key={i} className="text-red-500 text-xs">{issue}</span>
                      ))}
                      {validationGst.result?.extractedBusinessName && !validationGst.result?.matchesSubmittedName && (
                        <span className="text-amber-600 text-xs">Name mismatch: "{validationGst.result.extractedBusinessName}"</span>
                      )}
                      <button onClick={() => { setForm({ ...form, documentUrl: "" }); setValidationGst({ loading: false }); }} className="text-red-500 underline ml-2">Remove</button>
                    </div>
                  )}
                </div>
                <div className="rounded-lg border border-gray-200 p-4">
                  <p className="text-sm font-medium text-gray-700 mb-2">2. Business Certificate (COI / Udyam / MSME) *</p>
                  <div className="flex items-center gap-3">
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={handleBusinessUpload}
                      className="block w-full text-sm text-gray-500 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                      disabled={uploadingBusiness}
                    />
                    {uploadingBusiness && <span className="text-sm text-blue-600">Uploading...</span>}
                  </div>
                  {form.businessDocumentUrl && (
                    <div className="flex items-center gap-2 text-sm mt-2">
                      {validationBusiness.result?.isValidDocument === false ? (
                        <AlertCircle className="h-4 w-4 text-red-500" />
                      ) : validationBusiness.result?.isValidDocument ? (
                        <CheckCircle className="h-4 w-4 text-green-500" />
                      ) : null}
                      <span className={validationBusiness.result?.isValidDocument ? "text-green-600" : "text-gray-600"}>
                        {validationBusiness.loading ? "Validating..." : validationBusiness.result?.isValidDocument ? "Validated" : "Uploaded"}
                      </span>
                      {validationBusiness.result?.issues?.map((issue: string, i: number) => (
                        <span key={i} className="text-red-500 text-xs">{issue}</span>
                      ))}
                      {validationBusiness.result?.extractedBusinessName && !validationBusiness.result?.matchesSubmittedName && (
                        <span className="text-amber-600 text-xs">Name mismatch: "{validationBusiness.result.extractedBusinessName}"</span>
                      )}
                      <button onClick={() => { setForm({ ...form, businessDocumentUrl: "" }); setValidationBusiness({ loading: false }); }} className="text-red-500 underline ml-2">Remove</button>
                    </div>
                  )}
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
                <Button onClick={handleSubmit} loading={submitMutation.isPending}>
                  {status === "REJECTED" ? "Resubmit" : "Submit KYC"}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {status !== "NOT_SUBMITTED" && kyc && (
        <Card>
          <CardHeader>
            <CardTitle>Submitted Details</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div><span className="text-gray-500">Business Name:</span> <span className="font-medium">{kyc.businessName}</span></div>
              <div><span className="text-gray-500">Business Type:</span> <span className="font-medium">{kyc.businessType}</span></div>
              <div className="col-span-2"><span className="text-gray-500">Address:</span> <span className="font-medium">{kyc.address}, {kyc.city}, {kyc.state} - {kyc.pincode}</span></div>
              {kyc.gstin && <div><span className="text-gray-500">GSTIN:</span> <span className="font-medium">{kyc.gstin}</span></div>}
              {kyc.pan && <div><span className="text-gray-500">PAN:</span> <span className="font-medium">{kyc.pan}</span></div>}
              {kyc.documentUrl && (
                <div><span className="text-gray-500">GST Cert:</span> <a href={kyc.documentUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline">View</a></div>
              )}
              {kyc.businessDocumentUrl && (
                <div><span className="text-gray-500">Business Cert:</span> <a href={kyc.businessDocumentUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline">View</a></div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {history.length > 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Submission History</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {history.map((entry) => (
                <div key={entry.id} className="flex items-center justify-between p-3 rounded-lg border border-gray-100">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{entry.businessName}</p>
                    <p className="text-xs text-gray-500">
                      {new Date(entry.submittedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                      {entry.reviewedAt && ` • Reviewed ${new Date(entry.reviewedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}`}
                    </p>
                    {entry.notes && <p className="text-xs text-red-500 mt-0.5">{entry.notes}</p>}
                  </div>
                  <Badge variant={
                    entry.status === "APPROVED" ? "success" :
                    entry.status === "REJECTED" ? "danger" :
                    entry.status === "PENDING" ? "warning" : "default"
                  } size="sm">{entry.status}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
