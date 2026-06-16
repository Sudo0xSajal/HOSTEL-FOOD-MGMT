import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth();
  if (!session || !session.user || !("role" in session.user) || (session.user.role !== "STAFF" && session.user.role !== "SUPER_ADMIN")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const scans = await prisma.mealScan.findMany({
    orderBy: { scannedAt: "desc" },
    take: 20,
    include: {
      student: { select: { room: true, user: { select: { name: true } } } },
    },
  });

  const formatted = scans.map((scan) => ({
    id: scan.id,
    name: scan.student.user.name,
    room: scan.student.room,
    meal: scan.meal.toLowerCase(),
    time: new Date(scan.scannedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
    status: scan.status === "SUCCESS" ? "success" : "duplicate",
  }));

  return NextResponse.json(formatted);
}