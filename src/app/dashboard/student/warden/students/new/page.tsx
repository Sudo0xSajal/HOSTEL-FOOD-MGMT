"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import DashboardShell from "@/components/DashboardShell";
import FormField from "@/components/FormField";
import { studentFormSchema, StudentFormData } from "@/lib/validations/student";

export default function NewStudentPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<StudentFormData>({
    resolver: zodResolver(studentFormSchema),
  });

  const onSubmit = async (data: StudentFormData) => {
    setLoading(true);
    setServerError("");
    try {
      const formData = new FormData();
      Object.entries(data).forEach(([key, value]) => {
        formData.append(key, value as string);
      });

      const res = await fetch("/api/warden/students", {
        method: "POST",
        body: formData,
      });
      if (!res.ok) {
        const err = await res.json();
        setServerError(err.error?.message || "Registration failed");
        setLoading(false);
        return;
      }
      router.push("/dashboard/warden/students");
      router.refresh();
    } catch (e) {
      setServerError("Network error");
      setLoading(false);
    }
  };

  return (
    <DashboardShell>
      <div className="max-w-2xl mx-auto">
        <h1 className="font-display text-3xl text-ink">Register Student</h1>
        <p className="mt-2 text-ink-soft">Add a new student to your block.</p>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-6 bg-surface rounded-2xl border border-line p-6">
          <FormField label="Full Name" {...register("name")} error={errors.name?.message} />
          <FormField label="Email" type="email" {...register("email")} error={errors.email?.message} />
          <FormField label="Phone" {...register("phone")} error={errors.phone?.message} />
          <FormField label="Room" {...register("room")} error={errors.room?.message} />
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Course" {...register("course")} error={errors.course?.message} />
            <FormField label="Semester" type="number" {...register("semester", { valueAsNumber: true })} error={errors.semester?.message} />
          </div>

          {/* Photo upload would be added here */}

          {serverError && <p className="text-brick text-sm">{serverError}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-ink px-5 py-3 text-sm font-medium text-surface hover:opacity-90 disabled:opacity-50"
          >
            {loading ? "Registering..." : "Register Student"}
          </button>
        </form>
      </div>
    </DashboardShell>
  );
}