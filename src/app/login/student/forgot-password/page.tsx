"use client";

import { useState } from "react";
import Link from "next/link";
import AuthShell from "@/components/AuthShell";
import FormField from "@/components/FormField";
import { toast } from "sonner";

export default function ForgotPasswordPage() {
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    const username = formData.get("username") as string;

    try {
      const res = await fetch("/api/student/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username }),
      });
      const data = await res.json();
      if (res.ok) {
        setSent(true);
        toast.success("Check the server console for the reset link.");
      } else {
        toast.error(data.error || "Something went wrong");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Student Portal"
      title="Forgot password"
      subtitle="Enter your username or email and we'll send you a reset link."
      aside={
        <div className="rounded-2xl border border-line bg-surface p-8 text-center">
          <div className="text-6xl mb-4">🔐</div>
          <h3 className="font-display text-xl text-ink">Reset your password</h3>
          <p className="mt-2 text-sm text-ink-soft">
            In production, you'd receive an email or WhatsApp. For now, the
            link appears in the server console.
          </p>
        </div>
      }
    >
      {sent ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-curry/30 bg-curry-soft p-4 text-sm text-curry">
            If an account exists with that username, a reset link has been
            logged to the server console. Check your terminal output.
          </div>
          <Link
            href="/login/student"
            className="block w-full rounded-xl bg-ink px-5 py-3 text-center text-sm font-medium text-surface transition-opacity hover:opacity-90"
          >
            Back to sign in
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField
            label="Username or Email"
            name="username"
            placeholder="e.g. 2026btcs0418"
            autoComplete="username"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-ink px-5 py-3 text-sm font-medium text-surface transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {loading ? "Sending..." : "Send reset link"}
          </button>
          <p className="text-center text-sm text-ink-soft">
            Remember your password?{" "}
            <Link href="/login/student" className="text-ink underline">
              Sign in
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
