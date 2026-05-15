"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Star, ChevronLeft, ChevronRight, Quote } from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

const testimonials = [
  {
    name: "Rajesh Gupta",
    business: "Real Estate Developer, Mumbai",
    quote: "Pehle humare sales team ko 100 calls karne mein poora din lag jaata tha. Ab Aiclex ka AI calling system 500 calls roz kar raha hai Hindi mein. Business badh gaya hai!",
    rating: 5,
    avatar: "RG",
  },
  {
    name: "Priya Sharma",
    business: "E-commerce Store Owner, Delhi",
    quote: "WhatsApp automation ne hamara customer support completely transform kar diya. Ab har message ka turant jawab milta hai. Best decision for our business!",
    rating: 5,
    avatar: "PS",
  },
  {
    name: "Amit Patel",
    business: "Insurance Advisor, Ahmedabad",
    quote: "Gujarati mein AI calling! Mujhe yakeen nahi ho raha tha jab tak khud try nahi kiya. Lead conversion rate 3x ho gaya hai. Game changer for Indian sales.",
    rating: 5,
    avatar: "AP",
  },
  {
    name: "Neha Singh",
    business: "Education Startup, Bangalore",
    quote: "The lead management system is brilliant. We went from spreadsheets to a proper CRM in one day. My team loves the kanban view. Highly recommend!",
    rating: 4,
    avatar: "NS",
  },
  {
    name: "Vikram Joshi",
    business: "Travel Agency, Pune",
    quote: "Hinglish mein AI ne hamare customer calls sambhal liye hain. Pehle hum 2 calls hi kar paate the ek time mein, ab 10 parallel calls ho rahe hain. 🔥",
    rating: 5,
    avatar: "VJ",
  },
];

export function Testimonials() {
  const [current, setCurrent] = React.useState(0);
  const itemsPerView = 3;
  const maxIndex = Math.max(0, testimonials.length - itemsPerView);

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
            Loved by Indian businesses
          </h2>
          <p className="mt-4 text-lg text-gray-600 max-w-2xl mx-auto">
            See what our customers have to say about Aiclex Business OS
          </p>
        </motion.div>

        <div className="relative">
          <div className="flex gap-6 overflow-hidden">
            {testimonials.map((t, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: 50 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className={cn(
                  "w-full min-w-[calc(100%-2rem)] sm:min-w-[calc(50%-1rem)] lg:min-w-[calc(33.33%-1.33rem)]",
                )}
                style={{ transform: `translateX(-${current * (100 / itemsPerView)}%)` }}
              >
                <div className="relative h-full rounded-2xl border border-gray-200 bg-white p-6 shadow-sm hover:shadow-md transition-all">
                  <Quote className="h-8 w-8 text-blue-100 mb-4" />
                  <p className="text-sm text-gray-700 leading-relaxed mb-6 line-clamp-5">
                    "{t.quote}"
                  </p>
                  <div className="flex items-center gap-1 mb-4">
                    {Array.from({ length: 5 }).map((_, j) => (
                      <Star
                        key={j}
                        className={cn(
                          "h-4 w-4",
                          j < t.rating ? "text-yellow-400 fill-yellow-400" : "text-gray-200",
                        )}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-3">
                    <Avatar name={t.avatar} size="md" />
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{t.name}</p>
                      <p className="text-xs text-gray-500">{t.business}</p>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          <div className="flex items-center justify-center gap-3 mt-8">
            <Button
              variant="outline"
              size="icon"
              onClick={() => setCurrent(Math.max(0, current - 1))}
              disabled={current === 0}
            >
              <ChevronLeft className="h-5 w-5" />
            </Button>
            {Array.from({ length: maxIndex + 1 }).map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrent(i)}
                className={cn(
                  "h-2 w-2 rounded-full transition-all",
                  i === current ? "bg-blue-600 w-6" : "bg-gray-300",
                )}
              />
            ))}
            <Button
              variant="outline"
              size="icon"
              onClick={() => setCurrent(Math.min(maxIndex, current + 1))}
              disabled={current === maxIndex}
            >
              <ChevronRight className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
