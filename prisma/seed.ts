import { PrismaClient, Role, MealType } from "@prisma/client";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

const prisma = new PrismaClient();

const QR_SECRET = process.env.QR_SECRET || "dev-secret-change-in-production";

async function main() {
  // Clean up existing data
  await prisma.mealScan.deleteMany();
  await prisma.student.deleteMany();
  await prisma.user.deleteMany();
  await prisma.block.deleteMany();
  await prisma.hostel.deleteMany();
  await prisma.mealWindow.deleteMany();

  const hostel = await prisma.hostel.create({
    data: { name: "Main Hostel" },
  });

  const blockA = await prisma.block.create({
    data: { name: "Block A", hostelId: hostel.id },
  });
  const blockB = await prisma.block.create({
    data: { name: "Block B", hostelId: hostel.id },
  });
  const blockC = await prisma.block.create({
    data: { name: "Block C", hostelId: hostel.id },
  });
  const blockD = await prisma.block.create({
    data: { name: "Block C", hostelId: hostel.id },
  });

  // Admin
  await prisma.user.create({
    data: {
      role: Role.SUPER_ADMIN,
      email: "admin@tiffin.edu",
      username: "admin",
      passwordHash: await bcrypt.hash("admin123", 10),
      name: "Super Admin",
    },
  });

  // Wardens — usernames are their emails
  const wardenA = await prisma.user.create({
    data: {
      role: Role.WARDEN,
      email: "warden.blockA@tiffin.edu",
      username: "warden.blockA@tiffin.edu",
      passwordHash: await bcrypt.hash("warden123", 10),
      name: "Warden Block A",
      blockId: blockA.id,
    },
  });

  const wardenB = await prisma.user.create({
    data: {
      role: Role.WARDEN,
      email: "warden.blockB@tiffin.edu",
      username: "warden.blockB@tiffin.edu",
      passwordHash: await bcrypt.hash("warden123", 10),
      name: "Warden Block B",
      blockId: blockB.id,
    },
  });

  // Meal windows
  await prisma.mealWindow.createMany({
    data: [
      { meal: MealType.BREAKFAST, startTime: "07:00", endTime: "09:30" },
      { meal: MealType.LUNCH, startTime: "12:30", endTime: "14:30" },
      { meal: MealType.SNACKS, startTime: "16:30", endTime: "18:00" },
      { meal: MealType.DINNER, startTime: "19:30", endTime: "21:30" },
    ],
  });

  const courses = ["B.Tech", "Diploma"];
  const courseSemesters: Record<string, number[]> = {
    "B.Tech": [3, 5, 7],
    "Diploma": [2, 4, 6],
  };

  // Students — all sequential, no block-based separation
  for (let i = 1; i <= 16; i++) {
    const block = i <= 8 ? blockA : blockB;
    const warden = i <= 8 ? wardenA : wardenB;
    const room = `${block.name === "Block A" ? "A" : "B"}-${100 + (i <= 8 ? i : i - 8)}`;
    const course = i <= 12 ? "B.Tech" : "Diploma";
    const sem = courseSemesters[course][i % 3];
    const diet = i % 3 === 0 ? "VEG" : "NON_VEG";
    const rollPrefix = course === "B.Tech" ? "BTCS" : "BTEC";
    const rollNumber = `2026${rollPrefix}${1000 + i}`;
    const password = `${rollNumber.slice(-4)}_pass`;

    await createStudent(warden.id, block.id, room, rollNumber, course, sem, diet, password);
  }

  // Sample scans for today
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const student = await prisma.student.findFirst({ where: { room: "A-101" } });
  const student2 = await prisma.student.findFirst({ where: { room: "A-102" } });

  if (student) {
    await prisma.mealScan.create({
      data: {
        studentId: student.id,
        meal: MealType.BREAKFAST,
        scannedBy: "scanner",
        status: "SUCCESS",
        date: today,
      },
    });
    await prisma.mealScan.create({
      data: {
        studentId: student.id,
        meal: MealType.LUNCH,
        scannedBy: "scanner",
        status: "SUCCESS",
        date: today,
      },
    });
  }
  if (student2) {
    await prisma.mealScan.create({
      data: {
        studentId: student2.id,
        meal: MealType.BREAKFAST,
        scannedBy: "scanner",
        status: "SUCCESS",
        date: today,
      },
    });
  }

  console.log("Seed data created successfully");
}

async function createStudent(
  wardenId: string,
  blockId: string,
  room: string,
  rollNumber: string,
  course: string,
  semester: number,
  diet: string,
  password: string
) {
  const username = rollNumber;
  const user = await prisma.user.create({
    data: {
      role: Role.STUDENT,
      username,
      passwordHash: await bcrypt.hash(password, 10),
      name: `Student ${room}`,
      blockId,
    },
  });

  const passId = `TF-${username.toUpperCase()}`;
  const qrSecret = jwt.sign(
    { sub: user.id, passId, name: `Student ${room}`, room },
    QR_SECRET,
    { algorithm: "HS256", expiresIn: "30d" }
  );

  await prisma.student.create({
    data: {
      userId: user.id,
      blockId,
      room,
      rollNumber,
      course,
      semester,
      diet,
      passId,
      qrSecret,
      status: "ACTIVE",
    },
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
