"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { registerUser } from "@/lib/api";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (phone.length !== 10) {
      setError("Please enter a valid 10-digit phone number");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      await registerUser({
        email,
        password,
        phone: `+91${phone}`,
        name: name || undefined,
      });
      router.push("/dashboard");
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || "";
      if (msg.includes("already registered")) {
        setError(msg);
      } else {
        setError(msg || "Registration failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="text-center mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Create account</h1>
        <p className="mt-2 text-sm text-gray-500">
          Sign up for your Aiclex Business OS account
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Full Name"
          type="text"
          placeholder="John Doe"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />

        <Input
          label="Email"
          type="email"
          placeholder="john@example.com"
          value={email}
          onChange={(e) => { setEmail(e.target.value); setError(""); }}
          error={error && error.includes("Email") ? error : ""}
          required
        />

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
          error={error && (error.includes("Phone") || error.includes("phone")) ? error : ""}
          maxLength={10}
          required
        />

        <Input
          label="Password"
          type="password"
          placeholder="At least 6 characters"
          value={password}
          onChange={(e) => { setPassword(e.target.value); setError(""); }}
          error={error && error.includes("Password") ? error : ""}
          required
        />

        <Input
          label="Confirm Password"
          type="password"
          placeholder="Enter password again"
          value={confirmPassword}
          onChange={(e) => { setConfirmPassword(e.target.value); setError(""); }}
          error={error && error.includes("match") ? error : ""}
          required
        />

        {error && !error.includes("Email") && !error.includes("Phone") && !error.includes("phone") && !error.includes("Password") && !error.includes("match") && (
          <p className="text-sm text-red-600">{error}</p>
        )}

        <Button
          type="submit"
          className="w-full"
          size="lg"
          loading={loading}
          disabled={!email || !phone || phone.length !== 10 || !password || !confirmPassword || loading}
        >
          Create Account <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-gray-500">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-blue-600 hover:text-blue-700">
          Sign in
        </Link>
      </p>

      <p className="mt-4 text-center text-xs text-gray-400">
        By continuing, you agree to our{" "}
        <Link href="#" className="text-blue-600 hover:text-blue-700">Terms</Link>
        {" and "}
        <Link href="#" className="text-blue-600 hover:text-blue-700">Privacy Policy</Link>
      </p>
    </div>
  );
}
