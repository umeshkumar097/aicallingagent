"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { sendOtp, verifyOtp } from "@/lib/api";
import { formatPhone } from "@/lib/utils";

export default function LoginWithOtpPage() {
  const router = useRouter();
  const [step, setStep] = React.useState<"phone" | "otp">("phone");
  const [phone, setPhone] = React.useState("");
  const [otp, setOtp] = React.useState<string[]>(Array(6).fill(""));
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");
  const [timer, setTimer] = React.useState(30);
  const [canResend, setCanResend] = React.useState(false);
  const inputRefs = React.useRef<(HTMLInputElement | null)[]>([]);

  React.useEffect(() => {
    if (step === "otp") {
      inputRefs.current[0]?.focus();
    }
  }, [step]);

  React.useEffect(() => {
    if (step === "otp" && timer > 0 && !canResend) {
      const interval = setInterval(() => setTimer((t) => t - 1), 1000);
      return () => clearInterval(interval);
    }
    if (timer === 0) setCanResend(true);
  }, [timer, canResend, step]);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (phone.length !== 10) {
      setError("Please enter a valid 10-digit phone number");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await sendOtp(`+91${phone}`);
      setStep("otp");
      setTimer(30);
      setCanResend(false);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to send OTP");
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    if (value && !/^\d$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    setError("");

    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    if (newOtp.every((d) => d !== "") && newOtp.join("").length === 6) {
      handleVerify(newOtp.join(""));
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text/plain").replace(/\D/g, "").slice(0, 6);
    const filled = [...Array(6)].map((_, i) => pasted[i] || "");
    setOtp(filled);
    if (filled.every((d) => d !== "") && filled.length === 6) {
      handleVerify(filled.join(""));
    }
  };

  const handleVerify = async (code?: string) => {
    const otpCode = code || otp.join("");
    if (otpCode.length !== 6) return;
    setLoading(true);
    setError("");
    try {
      await verifyOtp(`+91${phone}`, otpCode);
      router.push("/dashboard");
    } catch (err: any) {
      setError(err?.response?.data?.message || "Invalid OTP");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setCanResend(false);
    setTimer(30);
    setOtp(Array(6).fill(""));
    try {
      await sendOtp(`+91${phone}`);
    } catch {
      setError("Failed to resend OTP");
    }
  };

  if (step === "otp") {
    return (
      <div>
        <button
          onClick={() => { setStep("phone"); setOtp(Array(6).fill("")); setError(""); }}
          className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-6"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>

        <div className="text-center mb-8">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-blue-100">
            <CheckCircle2 className="h-7 w-7 text-blue-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Enter OTP</h1>
          <p className="mt-2 text-sm text-gray-500">
            Code sent to{" "}
            <span className="font-medium text-gray-700">
              {formatPhone(`+91${phone}`)}
            </span>
          </p>
        </div>

        <div className="space-y-6">
          <div className="flex items-center justify-center gap-3" onPaste={handlePaste}>
            {otp.map((digit, index) => (
              <input
                key={index}
                ref={(el) => { inputRefs.current[index] = el; }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleOtpChange(index, e.target.value)}
                onKeyDown={(e) => handleOtpKeyDown(index, e)}
                className="h-14 w-12 rounded-xl border-2 border-gray-200 text-center text-xl font-bold text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
                autoComplete="one-time-code"
              />
            ))}
          </div>

          {error && <p className="text-center text-sm text-red-600">{error}</p>}

          <Button
            onClick={() => handleVerify()}
            className="w-full"
            size="lg"
            loading={loading}
            disabled={otp.some((d) => d === "") || loading}
          >
            {loading ? "Verifying..." : "Verify OTP"}
          </Button>

          <div className="text-center">
            {canResend ? (
              <button onClick={handleResend} className="text-sm font-medium text-blue-600 hover:text-blue-700">
                Resend OTP
              </button>
            ) : (
              <p className="text-sm text-gray-400">
                Resend in <span className="font-medium text-gray-600">{timer}s</span>
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="text-center mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Welcome back</h1>
        <p className="mt-2 text-sm text-gray-500">
          Sign in to your Aiclex Business OS account
        </p>
      </div>

      <form onSubmit={handleSendOtp} className="space-y-4">
        <Input
          label="Phone Number"
          type="tel"
          placeholder="98765 43210"
          showPhonePrefix
          value={phone}
          onChange={(e) => {
            setPhone(e.target.value.replace(/\D/g, "").slice(0, 10));
            setError("");
          }}
          error={error}
          maxLength={10}
        />
        <Button type="submit" className="w-full" size="lg" loading={loading} disabled={phone.length !== 10 || loading}>
          Send OTP <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      </form>

      <p className="mt-6 text-center text-xs text-gray-400">
        By continuing, you agree to our{" "}
        <Link href="#" className="text-blue-600 hover:text-blue-700">Terms</Link>
        {" and "}
        <Link href="#" className="text-blue-600 hover:text-blue-700">Privacy Policy</Link>
      </p>
    </div>
  );
}
