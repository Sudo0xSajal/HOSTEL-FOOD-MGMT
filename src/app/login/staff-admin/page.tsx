"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AuthShell from "@/components/AuthShell";
import FormField from "@/components/FormField";
import HostelSnapshot from "@/components/HostelSnapshot";

type Role = "warden" | "admin";

const ROLE_COPY: Record<Role, { title: string; subtitle: string }> = {
  warden: {
    title: "Sign in as a warden",
    subtitle:
      "Register students, generate their mess passes, and review your block's meal analytics.",
  },
  admin: {
    title: "Sign in as an admin",
    subtitle:
      "Create and manage warden accounts, and oversee mess activity across every hostel block.",
  },
};

export default function StaffAdminLoginPage() {
  const router = useRouter();
  const [role, setRole] = useState<Role>("warden");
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
      // Fetch session to determine role and redirect accordingly
      const res = await fetch("/api/auth/session");
      const session = await res.json();
      if (session?.user?.role === "SUPER_ADMIN") {
        router.push("/dashboard/admin");
      } else if (session?.user?.role === "WARDEN") {
        router.push("/dashboard/warden");
      } else {
        setError("Invalid role");
      }
      router.refresh();
    }
  };

  return (
    <AuthShell
      eyebrow="Admin & Warden Portal"
      title={ROLE_COPY[role].title}
      subtitle={ROLE_COPY[role].subtitle}
      aside={<HostelSnapshot />}
    >
      <div
        role="tablist"
        aria-label="Sign in as"
        className="mb-6 inline-flex rounded-full border border-line bg-surface p-1"
      >
        {(["warden", "admin"] as Role[]).map((r) => (
          <button
            key={r}
            type="button"
            role="tab"
            aria-selected={role === r}
            onClick={() => setRole(r)}
            className={`rounded-full px-4 py-2 text-sm font-medium capitalize transition-colors ${
              role === r
                ? "bg-ink text-surface"
                : "text-ink-soft hover:text-ink"
            }`}
          >
            {r}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField
          label="Email"
          type="email"
          name="email"
          placeholder={
            role === "warden" ? "warden.blockc@hostel.edu" : "admin@hostel.edu"
          }
          autoComplete="email"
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
        <p className="font-medium text-ink">
          {role === "warden" ? "First time as a warden?" : "First admin account?"}
        </p>
        <p className="mt-1 leading-relaxed">
          {role === "warden"
            ? "Your account is created by an admin. If you don't have credentials yet, ask your hostel admin to add you."
            : "Admin accounts are provisioned during setup. Contact your system owner if you need access."}
        </p>
      </div>

      <p className="mt-6 text-center text-sm text-ink-soft">
        Looking for the student portal?{" "}
        <Link href="/login/student" className="text-ink underline">
          Sign in here
        </Link>{" "}
        ·{" "}
        <Link href="/scanner" className="text-ink underline">
          Staff scanner
        </Link>
      </p>
    </AuthShell>
  );
}
