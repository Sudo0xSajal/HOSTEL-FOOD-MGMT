"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AuthShell from "@/components/AuthShell";
import FormField from "@/components/FormField";

export default function StaffLoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    const formData = new FormData(e.currentTarget);
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;

    const result = await signIn("credentials", {
      username: email,
      password,
      redirect: false,
    });

    if (result?.error) {
      setError("Invalid credentials");
      setLoading(false);
    } else {
      // Verify role — redirect to scanner if STAFF
      const res = await fetch("/api/auth/session");
      const session = await res.json();
      if (session?.user?.role === "STAFF") {
        router.push("/scanner");
      } else if (session?.user?.role === "SUPER_ADMIN") {
        router.push("/dashboard/admin");
      } else {
        setError("Access denied. Use the admin/warden portal instead.");
        setLoading(false);
      }
      router.refresh();
    }
  };

  return (
    <AuthShell
      eyebrow="Staff Scanner"
      title="Sign in as scanning staff"
      subtitle="Use the credentials provided by your hostel admin. Once signed in, you can open the camera and scan student QR passes."
      aside={
        <div className="rounded-2xl border border-line bg-surface p-8 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-xl bg-brick-soft text-brick mb-5">
            <span className="text-3xl font-bold">S</span>
          </div>
          <h3 className="font-display text-xl text-ink">Staff access only</h3>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            Scanning staff log meals at the counter. Your account is tied to a
            specific block if your admin assigned one.
          </p>
          <div className="mt-5 rounded-xl bg-surface-2 p-3 text-xs text-ink-soft">
            <p className="font-mono uppercase tracking-[0.1em]">
              Don't have an account?
            </p>
            <p className="mt-1">
              Ask your hostel admin to create a staff account for you.
            </p>
          </div>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField
          label="Email or Username"
          type="text"
          name="email"
          placeholder="e.g. staff@hostel.edu"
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

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-ink px-5 py-3 text-sm font-medium text-surface transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {loading ? "Signing in..." : "Sign in to scan"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-soft">
        Not a staff member?{" "}
        <Link href="/login/staff-admin" className="text-ink underline">
          Admin & warden portal
        </Link>{" "}
        ·{" "}
        <Link href="/login/student" className="text-ink underline">
          Student portal
        </Link>
      </p>
    </AuthShell>
  );
}
