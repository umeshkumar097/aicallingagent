"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { useAuthStore } from "@/store";
import { getMe } from "@/lib/api";
import { PageLoader } from "@/components/ui/loading";

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { user, isAuthenticated, isLoading, setUser, setLoading } = useAuthStore();

  React.useEffect(() => {
    const token = typeof window !== "undefined" ? localStorage.getItem("aiclex_token") : null;
    if (!token) {
      setLoading(false);
      router.replace("/login");
      return;
    }

    if (!isAuthenticated) {
      getMe()
        .then((res) => {
          setUser(res);
        })
        .catch(() => {
          router.replace("/login");
        });
    }
  }, []);

  if (isLoading || !isAuthenticated) {
    return <PageLoader />;
  }

  return <DashboardLayout>{children}</DashboardLayout>;
}
