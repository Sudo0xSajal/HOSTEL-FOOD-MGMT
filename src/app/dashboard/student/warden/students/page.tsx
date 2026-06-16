"use client";

import { useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import Link from "next/link";

type Student = {
  id: string;
  room: string;
  course: string;
  semester: number;
  passId: string;
  status: string;
  user: { name: string; email?: string; phone?: string };
};

export default function WardenStudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/warden/students?q=${search}`)
      .then((res) => res.json())
      .then((data) => {
        setStudents(data);
        setLoading(false);
      });
  }, [search]);

  return (
    <DashboardShell>
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-display text-3xl text-ink">Students</h1>
            <p className="text-ink-soft mt-1">Manage your block's student roster</p>
          </div>
          <Link
            href="/dashboard/warden/students/new"
            className="rounded-full bg-ink px-5 py-3 text-sm font-medium text-surface hover:opacity-90"
          >
            Add Student
          </Link>
        </div>

        <input
          type="search"
          placeholder="Search by name, room, or course..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-xl border border-line bg-surface px-4 py-3 text-sm text-ink placeholder:text-ink-soft/60 mb-6 focus:outline-none focus:border-curry"
        />

        {loading ? (
          <div className="text-center text-ink-soft py-12">Loading...</div>
        ) : students.length === 0 ? (
          <div className="text-center py-12 bg-surface rounded-2xl border border-line">
            <p className="text-ink-soft">No students found. Add a new student to get started.</p>
          </div>
        ) : (
          <div className="rounded-2xl border border-line bg-surface overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-surface-2">
                <tr>
                  <th className="px-6 py-3 text-left font-medium text-ink-soft uppercase tracking-wider">Name</th>
                  <th className="px-6 py-3 text-left font-medium text-ink-soft uppercase tracking-wider">Room</th>
                  <th className="px-6 py-3 text-left font-medium text-ink-soft uppercase tracking-wider">Course</th>
                  <th className="px-6 py-3 text-left font-medium text-ink-soft uppercase tracking-wider">Sem</th>
                  <th className="px-6 py-3 text-left font-medium text-ink-soft uppercase tracking-wider">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {students.map((s) => (
                  <tr key={s.id} className="hover:bg-surface-2/50">
                    <td className="px-6 py-4 text-ink font-medium">{s.user.name}</td>
                    <td className="px-6 py-4 font-mono text-ink-soft">{s.room}</td>
                    <td className="px-6 py-4">{s.course}</td>
                    <td className="px-6 py-4">Sem {s.semester}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                          s.status === "ACTIVE"
                            ? "bg-curry-soft text-curry"
                            : "bg-brick-soft text-brick"
                        }`}
                      >
                        {s.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}