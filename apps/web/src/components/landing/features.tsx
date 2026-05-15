"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Phone, MessageCircle, Users, Workflow, BarChart3, Globe, Shield, Zap, Headphones } from "lucide-react";

const features = [
  {
    icon: Phone,
    title: "AI Calling in Hindi & Hinglish",
    description: "AI-powered sales calls that speak your customer's language. Supports Hindi, English, Hinglish, Gujarati, Marathi, and more.",
    color: "bg-blue-100 text-blue-600",
  },
  {
    icon: MessageCircle,
    title: "WhatsApp-first CRM",
    description: "Shared WhatsApp inbox with templates, quick replies, and automation. Connect your existing WhatsApp Business number.",
    color: "bg-green-100 text-[#25D366]",
  },
  {
    icon: Users,
    title: "Smart Lead Management",
    description: "Kanban boards, lead scoring, and stage tracking. Never lose track of a potential customer again.",
    color: "bg-purple-100 text-purple-600",
  },
  {
    icon: Workflow,
    title: "Visual Workflow Automation",
    description: "Drag-and-drop workflow builder. Automate follow-ups, lead assignments, and WhatsApp messages without coding.",
    color: "bg-orange-100 text-orange-600",
  },
  {
    icon: BarChart3,
    title: "Analytics & Insights",
    description: "Real-time dashboards with call metrics, conversion funnels, team performance, and revenue tracking.",
    color: "bg-indigo-100 text-indigo-600",
  },
  {
    icon: Headphones,
    title: "Indian Priority Support",
    description: "Dedicated support team available on WhatsApp and phone. Hindi and English support included.",
    color: "bg-teal-100 text-teal-600",
  },
];

export function Features() {
  return (
    <section className="py-20 lg:py-28 bg-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl font-bold text-gray-900 sm:text-4xl">
            Everything you need to grow your business
          </h2>
          <p className="mt-4 text-lg text-gray-600 max-w-2xl mx-auto">
            From AI calling to WhatsApp automation — Aiclex Business OS is the complete sales platform for Indian businesses.
          </p>
        </motion.div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="group rounded-2xl border border-gray-200 bg-white p-6 hover:shadow-lg hover:border-blue-200 transition-all"
            >
              <div className={`inline-flex h-12 w-12 items-center justify-center rounded-xl ${feature.color} mb-4`}>
                <feature.icon className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">{feature.title}</h3>
              <p className="text-sm text-gray-600 leading-relaxed">{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
