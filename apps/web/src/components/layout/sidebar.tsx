"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Phone,
  PhoneCall,
  MessageCircle,
  Workflow,
  Megaphone,
  BarChart3,
  Users2,
  CreditCard,
  Settings,
  Bot,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useSidebarStore, useAuthStore } from "@/store";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/leads", label: "Leads", icon: Users },
  { href: "/calls", label: "Calls", icon: Phone },
  { href: "/agents", label: "Agents", icon: Bot },
  { href: "/phone-numbers", label: "Phone Numbers", icon: PhoneCall },
  { href: "/whatsapp", label: "WhatsApp", icon: MessageCircle },
  { href: "/workflows", label: "Workflows", icon: Workflow },
  { href: "/campaigns", label: "Campaigns", icon: Megaphone },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/team", label: "Team", icon: Users2 },
  { href: "/billing", label: "Billing", icon: CreditCard },
  { href: "/settings", label: "Settings", icon: Settings },
];

const roleLabels: Record<string, string> = {
  ADMIN: "Admin",
  MANAGER: "Manager",
  AGENT: "Agent",
  SUPPORT: "Support",
};

const roleBadgeVariants: Record<string, "primary" | "warning" | "default" | "info"> = {
  ADMIN: "primary",
  MANAGER: "warning",
  AGENT: "default",
  SUPPORT: "info",
};

export function Sidebar() {
  const pathname = usePathname();
  const { isOpen, close } = useSidebarStore();
  const { user } = useAuthStore();

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={close}
        />
      )}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-white border-r border-gray-200 transition-transform duration-300 lg:static lg:translate-x-0",
          isOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-16 items-center justify-between px-6 border-b border-gray-100">
          <Link href="/dashboard" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600">
              <span className="text-sm font-bold text-white">A</span>
            </div>
            <span className="text-base font-semibold text-gray-900">
              Aiclex <span className="text-blue-600">Business OS</span>
            </span>
          </Link>
          <button onClick={close} className="rounded-lg p-1 text-gray-400 hover:text-gray-600 lg:hidden">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <ul className="space-y-1">
            {navItems.map((item) => {
              const isActive = pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={close}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                      isActive
                        ? "bg-blue-50 text-blue-700"
                        : "text-gray-600 hover:bg-gray-50 hover:text-gray-900",
                    )}
                  >
                    <Icon className={cn("h-5 w-5 shrink-0", isActive && "text-blue-600")} />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="border-t border-gray-100 p-4">
          <div className="flex items-center gap-3">
            <Avatar name={user?.name} src={user?.avatarUrl} size="md" />
            <div className="flex-1 min-w-0">
              <p className="truncate text-sm font-medium text-gray-900">
                {user?.name || "User"}
              </p>
              <Badge variant={roleBadgeVariants[user?.role || "AGENT"]} size="sm">
                {roleLabels[user?.role || "AGENT"]}
              </Badge>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
