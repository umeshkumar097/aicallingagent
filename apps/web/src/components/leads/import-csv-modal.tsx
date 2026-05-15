"use client";

import * as React from "react";
import { useDropzone } from "react-dropzone";
import { Upload, FileSpreadsheet, Download, CheckCircle2, XCircle, Loader2, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { importLeads } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

interface ImportCsvModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

type ImportStatus = "idle" | "uploading" | "mapping" | "importing" | "success" | "error";

export function ImportCsvModal({ open, onOpenChange, onSuccess }: ImportCsvModalProps) {
  const [file, setFile] = React.useState<File | null>(null);
  const [status, setStatus] = React.useState<ImportStatus>("idle");
  const [progress, setProgress] = React.useState(0);
  const [result, setResult] = React.useState<{ imported: number; failed: number; errors?: string[] } | null>(null);
  const [columns, setColumns] = React.useState<string[]>([]);

  const onDrop = React.useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      setFile(acceptedFiles[0]);
      setStatus("mapping");
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target?.result as string;
        const firstLine = text?.split("\n")[0];
        if (firstLine) {
          setColumns(firstLine.split(",").map((c) => c.trim()));
        }
      };
      reader.readAsText(acceptedFiles[0].slice(0, 1024));
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "text/csv": [".csv"], "application/vnd.ms-excel": [".csv"] },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024,
  });

  const handleImport = async () => {
    if (!file) return;
    setStatus("importing");
    setProgress(0);
    try {
      const interval = setInterval(() => {
        setProgress((p) => Math.min(p + 10, 90));
      }, 500);
      const res = await importLeads(file);
      clearInterval(interval);
      setProgress(100);
      setResult({ imported: res.data?.imported || 0, failed: res.data?.failed || 0, errors: res.data?.errors });
      setStatus("success");
      toast.success(`${res.data?.imported || 0} leads imported successfully`);
      onSuccess?.();
    } catch (error: any) {
      setStatus("error");
      setResult({ imported: 0, failed: 0, errors: [error?.response?.data?.message || "Import failed"] });
      toast.error(error?.response?.data?.message || "Import failed");
    }
  };

  const resetState = () => {
    setFile(null);
    setStatus("idle");
    setProgress(0);
    setResult(null);
    setColumns([]);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) resetState(); onOpenChange(o); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Import Leads from CSV</DialogTitle>
          <DialogDescription>
            Upload a CSV file with your leads. Download the template to see the required format.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {status === "idle" && (
            <>
              <div
                {...getRootProps()}
                className={cn(
                  "flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 transition-colors",
                  isDragActive
                    ? "border-blue-500 bg-blue-50"
                    : "border-gray-300 hover:border-gray-400 bg-gray-50",
                )}
              >
                <input {...getInputProps()} />
                <Upload className="mb-3 h-8 w-8 text-gray-400" />
                <p className="text-sm font-medium text-gray-700">
                  {isDragActive ? "Drop your CSV here" : "Drag & drop your CSV file here"}
                </p>
                <p className="mt-1 text-xs text-gray-500">or click to browse (max 10MB)</p>
              </div>
              <div className="text-center">
                <button className="inline-flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700">
                  <Download className="h-3 w-3" />
                  Download template CSV
                </button>
              </div>
            </>
          )}

          {status === "mapping" && columns.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm">
                <FileSpreadsheet className="h-5 w-5 text-green-600" />
                <span className="font-medium text-gray-700">{file?.name}</span>
                <Badge variant="success" size="sm">{(file?.size || 0) / 1024 < 1024 ? `${((file?.size || 0) / 1024).toFixed(0)} KB` : `${((file?.size || 0) / 1024 / 1024).toFixed(1)} MB`}</Badge>
              </div>
              <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
                <p className="text-xs font-medium text-gray-500 mb-2">Detected Columns:</p>
                <div className="flex flex-wrap gap-1.5">
                  {columns.map((col, i) => (
                    <Badge key={i} variant="default" size="sm">{col}</Badge>
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" size="sm" onClick={resetState}>Choose different file</Button>
                <Button size="sm" onClick={handleImport}>Start Import</Button>
              </div>
            </div>
          )}

          {status === "importing" && (
            <div className="space-y-4 py-6 text-center">
              <Loader2 className="mx-auto h-8 w-8 animate-spin text-blue-600" />
              <p className="text-sm font-medium text-gray-700">Importing leads...</p>
              <div className="h-2 w-full rounded-full bg-gray-200 overflow-hidden">
                <div
                  className="h-full rounded-full bg-blue-600 transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-xs text-gray-500">{progress}%</p>
            </div>
          )}

          {status === "success" && result && (
            <div className="space-y-4 py-4 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-green-500" />
              <div>
                <p className="text-lg font-semibold text-gray-900">Import Complete</p>
                <p className="mt-1 text-sm text-gray-500">
                  Successfully imported {result.imported} leads
                </p>
              </div>
              {result.failed > 0 && (
                <div className="rounded-lg bg-red-50 p-3 text-left">
                  <p className="text-xs font-medium text-red-700 mb-1">{result.failed} failed</p>
                  {result.errors?.slice(0, 3).map((err, i) => (
                    <p key={i} className="text-xs text-red-600">• {err}</p>
                  ))}
                </div>
              )}
              <Button onClick={() => { resetState(); onOpenChange(false); }}>Done</Button>
            </div>
          )}

          {status === "error" && result && (
            <div className="space-y-4 py-4 text-center">
              <XCircle className="mx-auto h-12 w-12 text-red-500" />
              <div>
                <p className="text-lg font-semibold text-gray-900">Import Failed</p>
                {result.errors?.map((err, i) => (
                  <p key={i} className="mt-1 text-sm text-red-600">{err}</p>
                ))}
              </div>
              <div className="flex justify-center gap-2">
                <Button variant="outline" onClick={resetState}>Try Again</Button>
                <Button onClick={() => onOpenChange(false)}>Close</Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
