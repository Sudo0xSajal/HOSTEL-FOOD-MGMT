import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth();
  // session.user may not have a typed 'role' property; use a safe cast to check role
  if (!session || (session.user as any)?.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const blocks = await prisma.block.findMany({
    include: { students: { include: { meals: true } } },
  });

  const data = blocks.map((block) => ({
    block: block.name,
    total: block.students.reduce((sum, s) => sum + s.meals.length, 0),
  }));

  return NextResponse.json(data);
}