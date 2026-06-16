"use client";

import { useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";

type BlockStats = {
  totalStudents: number;
  mealsServedToday: number;
  // etc.
};

export default function WardenDashboard() {
  const [stats, setStats] = useState<BlockStats | null>(null);

  useEffect(() => {
    fetch("/api/warden/analytics")
      .then((res) => res.json())
      .then(setStats)
      .catch(() => {});
  }, []);

  return (
    <DashboardShell>
      <div className="max-w-6xl mx-auto">
        <h1 className="font-display text-3xl text-ink">Block Snapshot</h1>
        <p className="mt-2 text-ink-soft">Today's overview for your assigned block.</p>
        {stats ? (
          <div className="mt-8 grid grid-cols-2 gap-6">
            <div className="rounded-2xl border border-line bg-surface p-6">
              <p className="font-mono text-xs uppercase text-ink-soft">Students</p>
              <p className="font-display text-3xl mt-2">{stats.totalStudents}</p>
            </div>
            <div className="rounded-2xl border border-line bg-surface p-6">
              <p className="font-mono text-xs uppercase text-ink-soft">Meals Served Today</p>
              <p className="font-display text-3xl mt-2">{stats.mealsServedToday}</p>
            </div>
          </div>
        ) : (
          <p className="mt-8 text-ink-soft">Loading stats...</p>
        )}
      </div>
    </DashboardShell>
  );
}