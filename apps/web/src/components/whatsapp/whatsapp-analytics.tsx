"use client";

import * as React from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { MessageCircle, Send, CheckCheck, Reply, BarChart3 } from "lucide-react";
import { StatCard } from "@/components/shared/stat-card";
import { ChartCard } from "@/components/shared/chart-card";

interface WhatsAppAnalyticsProps {
  messagesSent?: number;
  messagesDelivered?: number;
  messagesRead?: number;
  responseRate?: number;
  templatePerformance?: { name: string; sent: number; clicked: number }[];
  busyHours?: { hour: string; messages: number }[];
}

const COLORS = ["#2563eb", "#25D366", "#f59e0b", "#ef4444", "#8b5cf6"];

export function WhatsAppAnalytics({
  messagesSent = 0,
  messagesDelivered = 0,
  messagesRead = 0,
  responseRate = 0,
  templatePerformance = [],
  busyHours = [],
}: WhatsAppAnalyticsProps) {
  const messageData = [
    { name: "Sent", value: messagesSent },
    { name: "Delivered", value: messagesDelivered },
    { name: "Read", value: messagesRead },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={<Send className="h-5 w-5" />}
          label="Messages Sent"
          value={messagesSent?.toLocaleString() || "0"}
          trend={{ value: 15, isUp: true }}
        />
        <StatCard
          icon={<CheckCheck className="h-5 w-5" />}
          label="Delivered"
          value={messagesDelivered?.toLocaleString() || "0"}
          trend={{ value: 12, isUp: true }}
        />
        <StatCard
          icon={<MessageCircle className="h-5 w-5" />}
          label="Read"
          value={messagesRead?.toLocaleString() || "0"}
          trend={{ value: 8, isUp: true }}
        />
        <StatCard
          icon={<Reply className="h-5 w-5" />}
          label="Response Rate"
          value={`${responseRate || 0}%`}
          trend={{ value: 5, isUp: true }}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard title="Message Delivery">
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={messageData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={5}
                dataKey="value"
              >
                {messageData.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  borderRadius: "12px",
                  border: "1px solid #e5e7eb",
                  boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1)",
                }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex justify-center gap-6 mt-2">
            {messageData.map((item, i) => (
              <div key={item.name} className="flex items-center gap-2">
                <div className="h-3 w-3 rounded-full" style={{ backgroundColor: COLORS[i] }} />
                <span className="text-xs text-gray-600">{item.name}: {item.value}</span>
              </div>
            ))}
          </div>
        </ChartCard>

        <ChartCard
          title="Template Performance"
          filter={{
            options: [
              { value: "7d", label: "Last 7 days" },
              { value: "30d", label: "Last 30 days" },
            ],
            value: "7d",
            onChange: () => {},
          }}
        >
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={templatePerformance}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#9ca3af" />
              <YAxis tick={{ fontSize: 11 }} stroke="#9ca3af" />
              <Tooltip
                contentStyle={{
                  borderRadius: "12px",
                  border: "1px solid #e5e7eb",
                  boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1)",
                }}
              />
              <Bar dataKey="sent" fill="#2563eb" radius={[4, 4, 0, 0]} name="Sent" />
              <Bar dataKey="clicked" fill="#25D366" radius={[4, 4, 0, 0]} name="Clicked" />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <ChartCard
        title="Busy Hours"
        filter={{
          options: [
            { value: "today", label: "Today" },
            { value: "week", label: "This Week" },
          ],
          value: "today",
          onChange: () => {},
        }}
      >
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={busyHours}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="hour" tick={{ fontSize: 11 }} stroke="#9ca3af" />
            <YAxis tick={{ fontSize: 11 }} stroke="#9ca3af" />
            <Tooltip
              contentStyle={{
                borderRadius: "12px",
                border: "1px solid #e5e7eb",
                boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1)",
              }}
            />
            <Bar dataKey="messages" fill="#25D366" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}
