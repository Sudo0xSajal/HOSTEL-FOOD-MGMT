"use client";

import { useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import { QRCodeSVG } from "qrcode.react";

type StudentData = {
  name: string;
  room: string;
  course: string;
  passId: string;
  qrToken: string;
  photoUrl?: string | null;
};

export default function StudentPassPage() {
  const [data, setData] = useState<StudentData | null>(null);

  useEffect(() => {
    fetch("/api/student/me")
      .then((res) => res.json())
      .then(setData);
  }, []);

  if (!data)
    return (
      <DashboardShell>
        <div className="flex items-center justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-curry border-t-transparent" />
        </div>
      </DashboardShell>
    );

  return (
    <DashboardShell>
      <div className="mx-auto max-w-lg text-center">
        <h1 className="font-display text-3xl text-ink">Your QR Pass</h1>
        <p className="mt-2 text-sm text-ink-soft">
          Show this to the mess staff at every meal. Hold it steady for the scanner.
        </p>
        <div className="mt-8 coupon-notch rounded-2xl border border-line bg-surface p-6 theme-sensitive-shadow">
          <p className="font-display text-xl text-ink">{data.name}</p>
          <p className="mt-1 font-mono text-sm text-ink-soft">
            {data.room} · {data.course}
          </p>
          <div className="mt-6 flex items-center justify-center rounded-xl bg-ink p-6">
            <QRCodeSVG
              value={data.qrToken}
              size={260}
              bgColor="transparent"
              fgColor="#f4f6f2"
              level="Q"
            />
          </div>
          <p className="mt-5 font-mono text-xs text-ink-soft">
            Pass ID: {data.passId}
          </p>
          <p className="mt-1 text-[10px] text-ink-soft/50">
            Present at counter for meal scanning
          </p>
        </div>
      </div>
    </DashboardShell>
  );
}
