"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

function Spinner({ className, size = "md" }: { className?: string; size?: "sm" | "md" | "lg" }) {
  const sizeClasses = { sm: "h-4 w-4", md: "h-6 w-6", lg: "h-10 w-10" };
  return (
    <div className={cn("flex items-center justify-center", className)}>
      <div className="relative">
        <div className={cn(
          "animate-spin rounded-full border-2 border-gray-100",
          sizeClasses[size],
        )}>
          <div className={cn(
            "absolute inset-0 rounded-full border-2 border-transparent border-t-blue-600",
            sizeClasses[size],
          )} />
        </div>
        <div className={cn(
          "absolute inset-0 rounded-full border-2 border-transparent border-b-purple-500 animate-spin",
          sizeClasses[size],
        )}
          style={{ animationDirection: 'reverse', animationDuration: '0.8s' }}
        />
      </div>
    </div>
  );
}

function PageLoader({ message }: { message?: string }) {
  const [dots, setDots] = React.useState("");

  React.useEffect(() => {
    const interval = setInterval(() => {
      setDots((prev) => (prev.length >= 3 ? "" : prev + "."));
    }, 400);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <div className="text-center">
        <div className="mx-auto mb-6 flex items-center justify-center">
          <div className="relative flex h-16 w-16 items-center justify-center">
            <div className="absolute inset-0 animate-ping rounded-full bg-blue-400/20" />
            <div className="absolute inset-2 animate-spin rounded-full border-2 border-transparent border-t-blue-600 border-r-purple-500 border-b-purple-500 border-l-blue-600" style={{ animationDuration: '1.2s' }} />
            <div className="absolute inset-4 animate-spin rounded-full border-2 border-transparent border-t-blue-400 border-b-purple-400" style={{ animationDuration: '0.8s', animationDirection: 'reverse' }} />
            <div className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-purple-600 shadow-lg shadow-blue-200">
              <span className="text-sm font-bold text-white">A</span>
            </div>
          </div>
        </div>
        <p className="text-sm font-medium text-gray-600">
          {message || `Loading${dots}`}
        </p>
        <p className="mt-1 text-xs text-gray-400">Aiclex Business OS</p>
      </div>
    </div>
  );
}

function Skeleton({ className }: { className?: string }) {
  return (
    <div className={cn("animate-pulse rounded-md bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 bg-[length:200%_100%] animate-shimmer", className)} />
  );
}

function CardSkeleton() {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <Skeleton className="mb-3 h-4 w-24" />
      <Skeleton className="mb-2 h-8 w-32" />
      <Skeleton className="h-3 w-48" />
    </div>
  );
}

function TableSkeleton({ rows = 5, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex animate-pulse gap-4" style={{ animationDelay: `${i * 0.05}s` }}>
          {Array.from({ length: cols }).map((_, j) => (
            <Skeleton key={j} className="h-6 flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}

export { Spinner, PageLoader, Skeleton, CardSkeleton, TableSkeleton };
