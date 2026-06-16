import Image from "next/image";
import Link from "next/link";
import {
  GraduationCap,
  ShieldCheck,
  ScanLine,
} from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import LandingCard from "@/components/LandingCard";

export default function Home() {
  return (
    <div className="relative flex flex-1 flex-col overflow-hidden">
      {/* ── Ambient background particles ── */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        {/* Radial gradient glow */}
        <div className="absolute -top-40 left-1/2 h-[600px] w-[600px] -translate-x-1/2 rounded-full bg-saffron/3 blur-3xl" />
        <div className="absolute -bottom-40 left-1/4 h-[500px] w-[500px] rounded-full bg-curry/2 blur-3xl" />
        <div className="absolute -right-20 top-1/3 h-[400px] w-[400px] rounded-full bg-brick/2 blur-3xl" />

        {/* Floating orbs */}
        <div
          className="absolute left-[15%] top-[20%] h-64 w-64 rounded-full bg-saffron/4 blur-3xl"
          style={{ animation: "float-1 18s ease-in-out infinite" }}
        />
        <div
          className="absolute right-[20%] top-[40%] h-48 w-48 rounded-full bg-curry/3 blur-3xl"
          style={{ animation: "float-2 22s ease-in-out infinite" }}
        />
        <div
          className="absolute bottom-[25%] left-[30%] h-56 w-56 rounded-full bg-brick/3 blur-3xl"
          style={{ animation: "float-3 20s ease-in-out infinite" }}
        />
      </div>

      {/* ── Header ── */}
      <header className="relative z-10 border-b border-line/60">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4 sm:py-5">
          {/* Logo + Brand */}
          <Link
            href="/"
            className="group flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
          >
            <div className="logo-shimmer relative flex h-10 w-10 items-center justify-center rounded-xl bg-surface-2">
              <Image
                src="/logo.svg"
                alt="College logo"
                width={28}
                height={28}
                className="h-7 w-7"
                priority
              />
            </div>
            <div className="flex flex-col leading-none">
              <span className="font-display text-xl tracking-tight text-ink sm:text-2xl">
                Tiffin
              </span>
              <span className="hidden font-mono text-[10px] uppercase tracking-[0.25em] text-ink-soft sm:block">
                Hostel Mess Management
              </span>
            </div>
          </Link>

          {/* Right — only ThemeToggle */}
          <div className="theme-toggle-rotate flex items-center">
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* ── Hero ── */}
      <section className="relative z-10 mx-auto w-full max-w-6xl px-6 pt-20 pb-14 sm:pt-28 sm:pb-20">
        <div className="mx-auto max-w-3xl text-center">
          {/* Badge */}
          <div
            className="fade-up mb-6 inline-flex items-center gap-2 rounded-full border border-saffron/20 bg-saffron-soft/40 px-4 py-1.5"
            style={{ animationDelay: "0ms" }}
          >
            <span className="h-2 w-2 rounded-full bg-saffron" />
            <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-saffron">
              Hostel Mess, Digitised
            </span>
          </div>

          {/* Headline */}
          <h1
            className="fade-up-hero font-display text-4xl leading-[1.05] tracking-tight sm:text-5xl md:text-6xl lg:text-7xl"
            style={{ animationDelay: "100ms" }}
          >
            One mess.{" "}
            <span className="italic text-saffron">Three portals.</span>
            <br />
            Zero confusion.
          </h1>

          {/* Subheadline */}
          <p
            className="fade-up mx-auto mt-6 max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg"
            style={{ animationDelay: "200ms" }}
          >
            One system for the whole hostel mess — students carry a single QR
            pass, staff scan it at every meal, and every dashboard updates in
            real time.
          </p>
        </div>
      </section>

      {/* ── Portal Cards ── */}
      <section className="relative z-10 mx-auto w-full max-w-6xl px-6 pb-20 sm:pb-28">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <LandingCard
            href="/login/student"
            icon={<GraduationCap size={28} strokeWidth={1.5} />}
            title="Student Portal"
            description="View your profile, today's meal status, and your personal QR pass. See your full attendance history at a glance."
            accent="curry"
            index={0}
          />
          <LandingCard
            href="/login/staff-admin"
            icon={<ShieldCheck size={28} strokeWidth={1.5} />}
            title="Admin & Warden"
            description="Register students, manage warden accounts, and track meal-wise consumption across the hostel in real time."
            accent="saffron"
            index={1}
          />
          <LandingCard
            href="/login/staff"
            icon={<ScanLine size={28} strokeWidth={1.5} />}
            title="Staff Scanner"
            description="Open the camera, scan a student's QR pass at the counter, and log breakfast, lunch, snacks, or dinner in one tap."
            accent="brick"
            index={2}
          />
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="relative z-10 mt-auto border-t border-line/60">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 px-6 py-8 text-xs text-ink-soft sm:flex-row sm:justify-between">
          <p className="font-mono uppercase tracking-[0.2em]">
            Tiffin · Hostel Mess Management
          </p>
          <p>
            Built as a final-year project · Roles: Admin, Warden, Staff,
            Student
          </p>
        </div>
      </footer>
    </div>
  );
}
