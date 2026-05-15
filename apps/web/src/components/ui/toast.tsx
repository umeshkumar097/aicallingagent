"use client";

import { Toaster } from "sonner";

function ToastProvider() {
  return (
    <Toaster
      position="top-right"
      toastOptions={{
        style: {
          fontFamily: "Inter, system-ui, sans-serif",
          borderRadius: "12px",
          padding: "12px 16px",
          border: "1px solid #e5e7eb",
        },
        className: "shadow-lg",
      }}
      richColors
      closeButton
    />
  );
}

export { ToastProvider };
export { toast } from "sonner";
