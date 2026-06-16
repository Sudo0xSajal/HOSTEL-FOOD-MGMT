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

  // Wardens
  const wardenA = await prisma.user.create({
    data: {
      role: Role.WARDEN,
      email: "warden.blockA@tiffin.edu",
      username: "warden_a",
      passwordHash: await bcrypt.hash("warden123", 10),
      name: "Amit Singh",
      phone: "+91-9876543210",
      blockId: blockA.id,
    },
  });

  const wardenB = await prisma.user.create({
    data: {
      role: Role.WARDEN,
      email: "warden.blockB@tiffin.edu",
      username: "warden_b",
      passwordHash: await bcrypt.hash("warden123", 10),
      name: "Priya Das",
      phone: "+91-9876543211",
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

  const studentNames = [
    "Aditi Sharma", "Rahul Verma", "Sneha Patel", "Arjun Nair",
    "Priya Kapoor", "Vikram Singh", "Ananya Gupta", "Rohit Joshi",
    "Divya Mehta", "Karan Desai", "Isha Reddy", "Manav Tiwari",
    "Neha Jain", "Siddharth Rao", "Tanya Chauhan", "Akash Malhotra",
    "Pooja Bhat", "Ravi Shankar", "Kriti Agarwal", "Harsh Shah",
    "Simran Kaur", "Deepak Yadav", "Aisha Khan", "Nitin Bose",
  ];

  const courses = ["B.Tech", "Diploma"];
  const courseSemesters: Record<string, number[]> = {
    "B.Tech": [3, 5, 7],
    "Diploma": [2, 4, 6],
  };

  let studentIndex = 0;

  // Students for Block A (mostly B.Tech)
  for (let i = 1; i <= 8; i++) {
    const room = `A-${100 + i}`;
    const course = "B.Tech";
    const sem = courseSemesters[course][i % 3];
    const name = studentNames[studentIndex] || `Student ${room}`;
    const diet = i % 3 === 0 ? "VEG" : "NON_VEG";
    const rollPrefix = "btcs";
    const randomNum = 1000 + i;
    const username = `2026${rollPrefix}${randomNum}`;

    await createStudent(wardenA.id, blockA.id, room, course, sem, name, username, diet);
    studentIndex++;
  }

  // Students for Block B (mix)
  for (let i = 1; i <= 8; i++) {
    const room = `B-${200 + i}`;
    const course = i <= 4 ? "B.Tech" : "Diploma";
    const sem = courseSemesters[course][i % 3];
    const name = studentNames[studentIndex] || `Student ${room}`;
    const diet = i % 2 === 0 ? "VEG" : "NON_VEG";
    const rollPrefix = course === "B.Tech" ? "btcs" : "btec";
    const randomNum = 2000 + i;
    const username = `2026${rollPrefix}${randomNum}`;

    await createStudent(wardenB.id, blockB.id, room, course, sem, name, username, diet);
    studentIndex++;
  }

  // Sample scan for today
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const student = await prisma.student.findFirst({ where: { room: "A-101" } });
  const student2 = await prisma.student.findFirst({ where: { room: "A-102" } });

  if (student) {
    await prisma.mealScan.create({
      data: {
        studentId: student.id,
        meal: MealType.BREAKFAST,
        scannedBy: "staff-demo",
        status: "SUCCESS",
        date: today,
      },
    });
    await prisma.mealScan.create({
      data: {
        studentId: student.id,
        meal: MealType.LUNCH,
        scannedBy: "staff-demo",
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
        scannedBy: "staff-demo",
        status: "SUCCESS",
        date: today,
      },
    });
  }

  console.log("✅ Seed data created successfully");
  console.log();
  console.log("📋 Login credentials:");
  console.log("  Admin:  admin / admin123");
  console.log("  Warden: warden_a / warden123 (Block A)");
  console.log("  Warden: warden_b / warden123 (Block B)");
}

async function createStudent(
  wardenId: string,
  blockId: string,
  room: string,
  course: string,
  semester: number,
  name: string,
  username: string,
  diet: string
) {
  const password = "student123";
  const user = await prisma.user.create({
    data: {
      role: Role.STUDENT,
      username,
      passwordHash: await bcrypt.hash(password, 10),
      name,
      blockId,
    },
  });

  const passId = `TF-${username.toUpperCase()}`;
  const qrSecret = jwt.sign(
    { sub: user.id, passId, name, room },
    QR_SECRET,
    { algorithm: "HS256", expiresIn: "30d" }
  );

  await prisma.student.create({
    data: {
      userId: user.id,
      blockId,
      room,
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
