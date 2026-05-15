"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { ArrowRight, Play, BarChart3, MessageCircle, Phone, Users } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-gray-50 via-white to-blue-50 py-20 lg:py-32">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(37,211,102,0.08),transparent_50%),radial-gradient(circle_at_70%_80%,rgba(37,99,235,0.08),transparent_50%)]" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-2 lg:gap-16 items-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="inline-flex items-center gap-2 rounded-full bg-green-50 px-4 py-1.5 text-sm font-medium text-green-700 mb-6">
              <span className="flex h-2 w-2 rounded-full bg-green-500 animate-pulse" />
              Trusted by 10,000+ Indian Businesses
            </div>
            <h1 className="text-4xl font-bold tracking-tight text-gray-900 sm:text-5xl lg:text-6xl">
              India's AI Sales &{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-blue-400">
                WhatsApp Automation
              </span>{" "}
              Platform
            </h1>
            <p className="mt-6 text-lg text-gray-600 leading-relaxed max-w-xl">
              Never miss a follow-up again. Aiclex Business OS automates your sales calls in Hindi, Hinglish, and 8+ Indian languages — with AI calling, WhatsApp CRM, and lead management in one dashboard.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-4">
              <Button size="lg" className="text-base">
                Start Free Trial <ArrowRight className="h-5 w-5 ml-2" />
              </Button>
              <Button variant="outline" size="lg" className="text-base">
                <Play className="h-5 w-5 mr-2" /> Book Demo
              </Button>
            </div>
            <p className="mt-4 text-sm text-gray-400">No credit card required • 14-day free trial • Cancel anytime</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="relative"
          >
            <div className="relative rounded-2xl bg-white border border-gray-200 shadow-2xl p-4">
              <div className="flex items-center gap-3 border-b border-gray-100 pb-4 mb-4">
                <div className="flex gap-1.5">
                  <div className="h-3 w-3 rounded-full bg-red-500" />
                  <div className="h-3 w-3 rounded-full bg-yellow-500" />
                  <div className="h-3 w-3 rounded-full bg-green-500" />
                </div>
                <span className="text-xs text-gray-400 font-medium">Aiclex Business OS — Dashboard Preview</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2 rounded-lg bg-gradient-to-r from-blue-50 to-purple-50 p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <BarChart3 className="h-4 w-4 text-blue-600" />
                      <span className="text-xs font-semibold text-gray-600">Today's Stats</span>
                    </div>
                    <span className="text-xs text-green-600 font-medium">+12% ↑</span>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { label: "Leads", value: "48", icon: Users, color: "text-blue-600" },
                      { label: "Calls", value: "156", icon: Phone, color: "text-green-600" },
                      { label: "WhatsApp", value: "89", icon: MessageCircle, color: "text-[#25D366]" },
                    ].map((stat) => (
                      <div key={stat.label} className="text-center">
                        <stat.icon className={`h-4 w-4 ${stat.color} mx-auto mb-1`} />
                        <p className="text-lg font-bold text-gray-900">{stat.value}</p>
                        <p className="text-xs text-gray-500">{stat.label}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="rounded-lg bg-green-50 p-3">
                  <MessageCircle className="h-4 w-4 text-[#25D366] mb-1" />
                  <p className="text-xs font-medium text-gray-700">WhatsApp Connected</p>
                  <p className="text-[10px] text-gray-500">12 unread</p>
                </div>
                <div className="rounded-lg bg-blue-50 p-3">
                  <Phone className="h-4 w-4 text-blue-600 mb-1" />
                  <p className="text-xs font-medium text-gray-700">AI Call Active</p>
                  <p className="text-[10px] text-gray-500">Rahul S. • 03:24</p>
                </div>
              </div>
            </div>
            <div className="absolute -bottom-4 -right-4 -z-10 h-full w-full rounded-2xl border border-gray-200 bg-gray-50" />
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="mt-20 grid grid-cols-2 gap-6 sm:grid-cols-4"
        >
          {[
            { value: "10,000+", label: "Leads Processed" },
            { value: "50,000+", label: "AI Calls Made" },
            { value: "95%", label: "Satisfaction Rate" },
            { value: "8+", label: "Indian Languages" },
          ].map((stat) => (
            <div key={stat.label} className="text-center">
              <p className="text-2xl sm:text-3xl font-bold text-gray-900">{stat.value}</p>
              <p className="text-sm text-gray-500 mt-1">{stat.label}</p>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
