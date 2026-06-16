import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import jwt, { type JwtPayload } from "jsonwebtoken";
import type { MealType } from "@prisma/client";

export async function POST(request: Request) {
  const session = await auth();
  if (!session || !session.user || (session.user.role !== "STAFF" && session.user.role !== "SUPER_ADMIN")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { qrToken, meal } = await request.json();
    if (!qrToken || !meal) {
      return NextResponse.json({ error: "Missing parameters" }, { status: 400 });
    }

    const QR_SECRET = process.env.QR_SECRET;
    if (!QR_SECRET) {
      console.error("QR_SECRET not configured");
      return NextResponse.json({ error: "Server misconfiguration" }, { status: 500 });
    }

    // validate meal value
    const allowedMeals = ["BREAKFAST", "LUNCH", "SNACKS", "DINNER"];
    const mealUpper = String(meal).toUpperCase();
    if (!allowedMeals.includes(mealUpper)) {
      return NextResponse.json({ error: "Invalid meal" }, { status: 400 });
    }

    // cast to Prisma MealType after validation
    const mealEnum = mealUpper as unknown as MealType;

    // Verify JWT
    let payload: JwtPayload & { sub: string; passId: string; name: string; room: string };
    try {
      payload = jwt.verify(qrToken, QR_SECRET) as JwtPayload & { sub: string; passId: string; name: string; room: string };
    } catch {
      return NextResponse.json({ status: "invalid", message: "Invalid QR code" }, { status: 200 });
    }

    const studentId = payload.sub;
    const passId = payload.passId;

    // Check student exists and is active
    const student = await prisma.student.findUnique({
      where: { id: studentId, passId },
      include: { user: { select: { name: true } } },
    });
    if (!student || student.status !== "ACTIVE") {
      return NextResponse.json({ status: "suspended", name: payload.name, room: payload.room });
    }

    // Check meal window (simplified: just check for duplicate today)
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const userId = session.user.id;
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Find or check for duplicate
    const existing = await prisma.mealScan.findFirst({
      where: {
        studentId: student.id,
        meal: mealEnum,
        date: today,
      },
    });

    if (existing) {
      return NextResponse.json({
        status: "duplicate",
        name: student.user.name,
        room: student.room,
      });
    }

    // Create scan
    await prisma.mealScan.create({
      data: {
        studentId: student.id,
        meal: mealEnum,
        scannedBy: userId,
        status: "SUCCESS",
        date: today,
      },
    });

    return NextResponse.json({
      status: "success",
      name: student.user.name,
      room: student.room,
    });
  } catch (error) {
    console.error("Scan error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}