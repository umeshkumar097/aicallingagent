"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Phone, MessageCircle, Bot, ArrowRight, CheckCircle2 } from "lucide-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";

const callSteps = [
  { icon: Bot, title: "AI calls the lead", description: "AI assistant dials the number using your caller ID" },
  { icon: MessageCircle, title: "Natural conversation", description: "AI talks in Hindi/Hinglish with human-like responses" },
  { icon: CheckCircle2, title: "Smart follow-up", description: "Lead is scored and moved to appropriate stage automatically" },
];

const whatsappSteps = [
  { icon: MessageCircle, title: "Message received", description: "Customer sends a message to your WhatsApp number" },
  { icon: Bot, title: "Auto-reply with AI", description: "AI responds instantly with relevant information" },
  { icon: CheckCircle2, title: "Lead created", description: "New lead is automatically created in your CRM" },
];

export function DemoSection() {
  return (
    <section className="py-20 lg:py-28 bg-gray-50">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <h2 className="text-3xl font-bold text-gray-900 sm:text-4xl">
            See how it works
          </h2>
          <p className="mt-4 text-lg text-gray-600 max-w-2xl mx-auto">
            Watch how Aiclex automates your sales process end-to-end
          </p>
        </motion.div>

        <Tabs defaultValue="calling" className="max-w-4xl mx-auto">
          <TabsList className="w-full justify-center mb-8">
            <TabsTrigger value="calling">
              <Phone className="h-4 w-4 mr-2" /> AI Calling Demo
            </TabsTrigger>
            <TabsTrigger value="whatsapp">
              <MessageCircle className="h-4 w-4 mr-2" /> WhatsApp Automation
            </TabsTrigger>
          </TabsList>

          <TabsContent value="calling">
            <div className="grid gap-8 lg:grid-cols-2 items-center">
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                className="space-y-6"
              >
                {callSteps.map((step, i) => (
                  <div key={i} className="flex gap-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100">
                      <step.icon className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{step.title}</p>
                      <p className="text-sm text-gray-500">{step.description}</p>
                    </div>
                  </div>
                ))}
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                className="rounded-2xl bg-white border border-gray-200 shadow-lg p-6"
              >
                <div className="flex items-center gap-3 mb-4 p-3 bg-green-50 rounded-xl">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-green-500">
                    <Bot className="h-4 w-4 text-white" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-gray-600">AI Assistant</p>
                    <p className="text-sm text-gray-900">Namaste! Main Aiclex ki taraf se bol rahi hoon...</p>
                  </div>
                </div>
                <div className="space-y-2 text-sm text-gray-500">
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-gray-50">
                    <Badge variant="success" size="sm">Interested</Badge>
                    <span>Customer asked about pricing</span>
                  </div>
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-gray-50">
                    <Badge variant="primary" size="sm">Appointment</Badge>
                    <span>Demo scheduled for tomorrow</span>
                  </div>
                </div>
              </motion.div>
            </div>
          </TabsContent>

          <TabsContent value="whatsapp">
            <div className="grid gap-8 lg:grid-cols-2 items-center">
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                className="space-y-6"
              >
                {whatsappSteps.map((step, i) => (
                  <div key={i} className="flex gap-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-100">
                      <step.icon className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{step.title}</p>
                      <p className="text-sm text-gray-500">{step.description}</p>
                    </div>
                  </div>
                ))}
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                className="rounded-2xl bg-white border border-gray-200 shadow-lg p-6"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="h-10 w-10 rounded-full bg-green-500 flex items-center justify-center text-white font-bold text-sm">
                    R
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-900">Rahul Sharma</p>
                    <p className="text-xs text-gray-500">+91 98765 43210</p>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="flex justify-start">
                    <div className="bg-gray-100 rounded-2xl rounded-bl-sm px-4 py-2.5 max-w-[80%]">
                      <p className="text-sm">Hi, I want to know more about your product</p>
                      <p className="text-[10px] text-gray-400 mt-1">10:23 AM</p>
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <div className="bg-[#dcf8c6] rounded-2xl rounded-br-sm px-4 py-2.5 max-w-[80%]">
                      <p className="text-sm">Namaste Rahul ji! Main aapki madad kar sakti hoon. Kya aap demo call ke liye interested hain?</p>
                      <p className="text-[10px] text-gray-500 mt-1">10:23 AM ✓✓</p>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </section>
  );
}
