import type { Metadata } from "next";
import "@/styles/globals.css";
import { Providers } from "./providers";
import { Toaster } from "sonner";

export const metadata: Metadata = {
  title: "Aiclex Business OS - AI Sales & WhatsApp Automation Platform",
  description:
    "India's AI Sales & WhatsApp Automation Platform. Automate sales calls in Hindi, Hinglish, and 8+ Indian languages with AI calling, WhatsApp CRM, and lead management.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased">
        <Providers>
          {children}
          <Toaster richColors position="top-right" />
        </Providers>
      </body>
    </html>
  );
}
