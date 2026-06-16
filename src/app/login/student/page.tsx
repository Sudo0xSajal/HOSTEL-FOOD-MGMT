"use client";

import { useState } from "react";
import { signIn, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AuthShell from "@/components/AuthShell";
import FormField from "@/components/FormField";
import QRPassCard from "@/components/QRPassCard";

export default function StudentLoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    const formData = new FormData(e.currentTarget);
    const username = formData.get("username") as string;
    const password = formData.get("password") as string;

    const result = await signIn("credentials", {
      username,
      password,
      redirect: false,
    });

    if (result?.error) {
      setError("Invalid username or password");
      setLoading(false);
    } else {
      // Verify the session belongs to a student role
      const res = await fetch("/api/auth/session");
      const session = await res.json();
      if (session?.user?.role === "STUDENT") {
        router.push("/dashboard/student");
        router.refresh();
      } else {
        // Wrong portal — sign out and show error
        await signOut({ redirect: false });
        setError("This portal is for students only. Use the admin & warden sign in.");
        setLoading(false);
      }
    }
  };

  return (
    <AuthShell
      eyebrow="Student Portal"
      title="Sign in to your mess pass"
      subtitle="Use the username and password sent to you by your warden over WhatsApp or email."
      aside={<QRPassCard />}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField
          label="Username"
          name="username"
          placeholder="e.g. 2026BTCS1001"
          autoComplete="username"
        />
        <FormField
          label="Password"
          type="password"
          name="password"
          placeholder="••••••••"
          autoComplete="current-password"
        />

        {error && (
          <p className="text-sm text-brick">{error}</p>
        )}

        <div className="flex items-center justify-between text-sm">
          <label className="flex items-center gap-2 text-ink-soft">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-line text-curry focus:ring-curry/30"
            />
            Stay signed in
          </label>
          <Link
            href="/login/student/forgot-password"
            className="text-ink-soft transition-colors hover:text-ink"
          >
            Forgot password?
          </Link>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-ink px-5 py-3 text-sm font-medium text-surface transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {loading ? "Signing in..." : "Sign in"}
        </button>
      </form>

      <div className="mt-8 rounded-xl border border-dashed border-line bg-surface-2 p-4 text-sm text-ink-soft">
        <p className="font-medium text-ink">New to Tiffin?</p>
        <p className="mt-1 leading-relaxed">
          Your warden creates your account when you move in. Once they save
          your details, your login arrives by WhatsApp or email — there&rsquo;s
          nothing to sign up for.
        </p>
      </div>

      <p className="mt-6 text-center text-sm text-ink-soft">
        Not a student?{" "}
        <Link href="/login/staff-admin" className="text-ink underline">
          Admin &amp; warden sign in
        </Link>{" "}
        ·{" "}
        <Link href="/scanner" className="text-ink underline">
          Staff scanner
        </Link>
      </p>
    </AuthShell>
  );
}
