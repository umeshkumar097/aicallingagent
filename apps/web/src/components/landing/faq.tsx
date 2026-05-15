"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const faqs = [
  {
    question: "What is Aiclex Business OS?",
    answer: "Aiclex Business OS is an AI-powered sales and communication platform designed for Indian businesses. It combines AI calling (in Hindi, Hinglish, and 8+ Indian languages), WhatsApp CRM, lead management, and workflow automation into one dashboard.",
  },
  {
    question: "How does AI calling work?",
    answer: "Our AI voice assistant makes outbound calls to your leads automatically. It speaks naturally in Hindi, Hinglish, English, and other Indian languages. The AI handles the conversation based on your sales script, answers questions, books appointments, and updates lead scores — all without human intervention.",
  },
  {
    question: "Which Indian languages do you support?",
    answer: "We currently support Hindi, English, Hinglish (Hindi+English mix), Gujarati, Marathi, Bengali, Tamil, Telugu, Kannada, and Malayalam. More languages are being added regularly.",
  },
  {
    question: "Can I integrate my existing WhatsApp number?",
    answer: "Yes! You can connect your existing WhatsApp Business number with Aiclex. We support WhatsApp Business API integration. The setup typically takes 24-48 hours for approval.",
  },
  {
    question: "What are the pricing plans?",
    answer: "We offer three plans: Starter at ₹999/month (up to 500 AI minutes, 1,000 WhatsApp messages, 3 team members), Growth at ₹2,999/month (3,000 AI minutes, 10,000 WhatsApp messages, 10 team members), and Enterprise at ₹9,999/month (unlimited everything).",
  },
  {
    question: "Do you provide GST invoices?",
    answer: "Yes, absolutely! All our plans include 18% GST as applicable. You will receive a proper GST invoice for every payment. Our GST number will be provided on the invoice.",
  },
  {
    question: "Is there a free trial?",
    answer: "Yes, we offer a 14-day free trial on all plans with no credit card required. You get full access to all features during the trial period. Cancel anytime.",
  },
  {
    question: "How is data security handled?",
    answer: "We take security seriously. All data is encrypted at rest and in transit. We are hosted on AWS servers in India (Mumbai region). We comply with Indian data protection laws and never share your data with third parties.",
  },
];

export function FAQ() {
  const [openIndex, setOpenIndex] = React.useState<number | null>(0);

  return (
    <section className="py-20 lg:py-28 bg-white">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl font-bold text-gray-900 sm:text-4xl">
            Frequently asked questions
          </h2>
          <p className="mt-4 text-lg text-gray-600">
            Everything you need to know about Aiclex Business OS
          </p>
        </motion.div>

        <div className="space-y-3">
          {faqs.map((faq, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.3, delay: index * 0.05 }}
              className="rounded-xl border border-gray-200 overflow-hidden"
            >
              <button
                onClick={() => setOpenIndex(openIndex === index ? null : index)}
                className="flex w-full items-center justify-between px-6 py-4 text-left transition-colors hover:bg-gray-50"
              >
                <span className="text-sm font-medium text-gray-900 pr-8">{faq.question}</span>
                <ChevronDown
                  className={cn(
                    "h-5 w-5 shrink-0 text-gray-400 transition-transform duration-200",
                    openIndex === index && "rotate-180",
                  )}
                />
              </button>
              {openIndex === index && (
                <div className="px-6 pb-4">
                  <p className="text-sm text-gray-600 leading-relaxed">{faq.answer}</p>
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
