"use client";

import { useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import AuthShell from "@/components/AuthShell";
import FormField from "@/components/FormField";
import { toast } from "sonner";

function ResetForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!token) return;
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    const newPassword = formData.get("password") as string;
    const confirmPassword = formData.get("confirmPassword") as string;

    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match");
      setLoading(false);
      return;
    }

    if (newPassword.length < 6) {
      toast.error("Password must be at least 6 characters");
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/student/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newPassword }),
      });
      const data = await res.json();
      if (res.ok) {
        setDone(true);
        toast.success("Password reset successfully!");
        setTimeout(() => router.push("/login/student"), 2000);
      } else {
        toast.error(data.error || "Something went wrong");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-brick/30 bg-brick-soft p-4 text-sm text-brick">
          Missing reset token. Please use the link from your reset email.
        </div>
        <Link
          href="/login/student/forgot-password"
          className="block w-full rounded-xl bg-ink px-5 py-3 text-center text-sm font-medium text-surface transition-opacity hover:opacity-90"
        >
          Request a new reset link
        </Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-curry/30 bg-curry-soft p-4 text-sm text-curry">
          Password reset successfully! Redirecting you to sign in...
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <FormField
        label="New Password"
        type="password"
        name="password"
        placeholder="At least 6 characters"
        autoComplete="new-password"
      />
      <FormField
        label="Confirm Password"
        type="password"
        name="confirmPassword"
        placeholder="Re-enter your new password"
        autoComplete="new-password"
      />
      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-xl bg-ink px-5 py-3 text-sm font-medium text-surface transition-opacity hover:opacity-90 disabled:opacity-50"
      >
        {loading ? "Resetting..." : "Reset password"}
      </button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <AuthShell
      eyebrow="Student Portal"
      title="Set new password"
      subtitle="Enter your new password below."
      aside={
        <div className="rounded-2xl border border-line bg-surface p-8 text-center">
          <div className="text-6xl mb-4">✅</div>
          <h3 className="font-display text-xl text-ink">Almost there</h3>
          <p className="mt-2 text-sm text-ink-soft">
            Choose a strong password you haven't used before.
          </p>
        </div>
      }
    >
      <Suspense fallback={<div className="text-sm text-ink-soft">Loading...</div>}>
        <ResetForm />
      </Suspense>
    </AuthShell>
  );
}
