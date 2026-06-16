import { z } from "zod";

export const studentFormSchema = z.object({
  name: z.string().min(2, "Name is required"),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().optional(),
  room: z.string().min(1, "Room is required"),
  course: z.string().min(1, "Course is required"),
  semester: z.coerce.number().int().min(1).max(8),
});

export type StudentFormData = z.infer<typeof studentFormSchema>;