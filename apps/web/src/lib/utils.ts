import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, currency = "INR"): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(date: string | Date, format: "short" | "long" | "relative" = "short"): string {
  if (!date) return "-";
  const d = new Date(date);
  if (format === "relative") {
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const minutes = Math.floor(diff / 60000);
    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    return d.toLocaleDateString("en-IN");
  }
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: format === "long" ? "numeric" : undefined,
  });
}

export function formatPhone(phone: string): string {
  const cleaned = phone.replace(/\D/g, "");
  if (cleaned.startsWith("91") && cleaned.length === 12) {
    return `+91 ${cleaned.slice(2, 7)} ${cleaned.slice(7)}`;
  }
  if (cleaned.length === 10) {
    return `+91 ${cleaned.slice(0, 5)} ${cleaned.slice(5)}`;
  }
  return phone;
}

export function getInitials(name: string): string {
  if (!name) return "?";
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function getStageColor(stage: string): string {
  const colors: Record<string, string> = {
    NEW_LEAD: "#6366f1",
    HOT_LEAD: "#ef4444",
    INTERESTED: "#f59e0b",
    FOLLOW_UP: "#3b82f6",
    APPOINTMENT_BOOKED: "#10b981",
    CLOSED: "#22c55e",
    LOST: "#6b7280",
  };
  return colors[stage] || "#6366f1";
}

export function getStageLabel(stage: string): string {
  const labels: Record<string, string> = {
    NEW_LEAD: "New Lead",
    HOT_LEAD: "Hot Lead",
    INTERESTED: "Interested",
    FOLLOW_UP: "Follow-up",
    APPOINTMENT_BOOKED: "Appointment Booked",
    CLOSED: "Closed",
    LOST: "Lost",
  };
  return labels[stage] || stage;
}

export function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    COMPLETED: "#22c55e",
    IN_PROGRESS: "#3b82f6",
    QUEUED: "#f59e0b",
    RINGING: "#8b5cf6",
    FAILED: "#ef4444",
    BUSY: "#6b7280",
    NO_ANSWER: "#6b7280",
    CANCELLED: "#6b7280",
    ACTIVE: "#22c55e",
    INACTIVE: "#6b7280",
    DRAFT: "#6b7280",
    SCHEDULED: "#3b82f6",
    RUNNING: "#22c55e",
    PAUSED: "#f59e0b",
  };
  return colors[status] || "#6b7280";
}

export function truncate(str: string, length: number): string {
  if (!str) return "";
  return str.length > length ? str.slice(0, length) + "..." : str;
}

export function generateColor(index: number): string {
  const colors = [
    "#6366f1", "#ef4444", "#f59e0b", "#3b82f6",
    "#10b981", "#8b5cf6", "#ec4899", "#14b8a6",
    "#f97316", "#06b6d4", "#84cc16", "#e11d48",
  ];
  return colors[index % colors.length];
}
