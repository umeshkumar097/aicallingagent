"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CTASection() {
  const [email, setEmail] = React.useState("");

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-blue-600 via-blue-700 to-blue-900 py-20 lg:py-28">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,rgba(255,255,255,0.1),transparent_50%)]" />
      <div className="relative mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <h2 className="text-3xl font-bold text-white sm:text-4xl">
            Ready to Transform Your Business?
          </h2>
          <p className="mt-4 text-lg text-blue-200 max-w-xl mx-auto">
            Join 10,000+ Indian businesses already using Aiclex. Start your free trial today — no credit card required.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3 max-w-md mx-auto">
            <input
              type="email"
              placeholder="Enter your work email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-12 w-full rounded-xl border border-blue-400/30 bg-white/10 px-4 text-sm text-white placeholder:text-blue-300 focus:outline-none focus:ring-2 focus:ring-white/50"
            />
            <Button size="lg" className="shrink-0 bg-white text-blue-700 hover:bg-blue-50 text-base">
              Book Free Demo <ArrowRight className="h-5 w-5 ml-2" />
            </Button>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-6 text-sm text-blue-200">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" /> 14-day free trial
            </span>
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" /> No credit card
            </span>
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" /> Cancel anytime
            </span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
