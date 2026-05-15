"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { PlanCard } from "@/components/billing/plan-card";

const plans = [
  {
    name: "Starter",
    price: 999,
    description: "Perfect for small businesses starting out",
    features: [
      { text: "500 AI call minutes/month", included: true },
      { text: "1,000 WhatsApp messages/month", included: true },
      { text: "Up to 3 team members", included: true },
      { text: "Basic lead management", included: true },
      { text: "Email support", included: true },
      { text: "AI calling in 3 languages", included: false },
      { text: "Workflow automation", included: false },
      { text: "Advanced analytics", included: false },
    ],
    ctaLabel: "Start Free Trial",
  },
  {
    name: "Growth",
    price: 2999,
    description: "For growing teams that need more power",
    features: [
      { text: "3,000 AI call minutes/month", included: true },
      { text: "10,000 WhatsApp messages/month", included: true },
      { text: "Up to 10 team members", included: true },
      { text: "Advanced lead management", included: true },
      { text: "Priority WhatsApp support", included: true },
      { text: "AI calling in 8+ languages", included: true },
      { text: "Workflow automation", included: true },
      { text: "Advanced analytics & reports", included: false },
    ],
    isPopular: true,
    ctaLabel: "Start Free Trial",
  },
  {
    name: "Enterprise",
    price: 9999,
    description: "For large teams with custom needs",
    features: [
      { text: "Unlimited AI call minutes", included: true },
      { text: "Unlimited WhatsApp messages", included: true },
      { text: "Unlimited team members", included: true },
      { text: "Enterprise lead management", included: true },
      { text: "Dedicated account manager", included: true },
      { text: "AI calling in 8+ languages", included: true },
      { text: "Custom workflow automation", included: true },
      { text: "Advanced analytics & API access", included: true },
    ],
    ctaLabel: "Contact Sales",
  },
];

export function PricingSection() {
  return (
    <section className="py-20 lg:py-28 bg-gray-50">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl font-bold text-gray-900 sm:text-4xl">
            Simple pricing for every business
          </h2>
          <p className="mt-4 text-lg text-gray-600 max-w-2xl mx-auto">
            All plans include a 14-day free trial. No hidden charges. GST invoices provided.
          </p>
        </motion.div>

        <div className="grid gap-8 lg:grid-cols-3 items-start max-w-5xl mx-auto">
          {plans.map((plan, index) => (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
            >
              <PlanCard {...plan} />
            </motion.div>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="mt-16 rounded-2xl border border-gray-200 bg-white p-8 shadow-sm max-w-4xl mx-auto"
        >
          <h3 className="text-lg font-semibold text-gray-900 mb-6 text-center">Compare Plans</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left py-3 pr-4 font-medium text-gray-500">Feature</th>
                  <th className="text-center py-3 px-4 font-medium text-gray-900">Starter</th>
                  <th className="text-center py-3 px-4 font-medium text-blue-600">Growth</th>
                  <th className="text-center py-3 px-4 font-medium text-gray-900">Enterprise</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {[
                  "AI Call Minutes", "WhatsApp Messages", "Team Members",
                  "Indian Languages", "Workflow Automation", "Advanced Analytics",
                  "API Access", "Priority Support",
                ].map((feature) => (
                  <tr key={feature}>
                    <td className="py-3 pr-4 text-gray-700">{feature}</td>
                    <td className="text-center py-3 px-4"><Check className="h-4 w-4 mx-auto text-green-500" /></td>
                    <td className="text-center py-3 px-4"><Check className="h-4 w-4 mx-auto text-green-500" /></td>
                    <td className="text-center py-3 px-4"><Check className="h-4 w-4 mx-auto text-green-500" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
