"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { usernameToEmail } from "@/lib/student-login";
import {
  baseUsername,
  generateStudentPassword,
  parseStudentLines,
} from "@/lib/student-accounts";

type ActionResult<T> = T | { error: string };

export interface LoginSlip {
  displayName: string;
  username: string;
  password: string;
}

const MAX_PER_PASTE = 60;
// Long enough that an account stays banned for good; reactivating lifts it.
const BAN_FOREVER = "876000h";

// Every action takes the school from the coach's own session, never from
// the browser, and re-checks that a target student belongs to it.
async function coachSchool(): Promise<ActionResult<{ schoolId: string }>> {
  const user = await requireRole("coach");
  if (!user.schoolId) return { error: "Your account isn't linked to a school yet." };
  return { schoolId: user.schoolId };
}

async function ownStudent(schoolId: string, studentId: string) {
  const admin = createAdminClient();
  const { data } = await admin
    .from("profiles")
    .select("id, display_name, username, active")
    .eq("id", studentId)
    .eq("school_id", schoolId)
    .eq("role", "student")
    .maybeSingle();
  return data;
}

export type CreateStudentsResult =
  | { slips: LoginSlip[]; warning?: string }
  | { error: string };

export async function createStudentsAction(
  formData: FormData,
): Promise<CreateStudentsResult> {
  const ctx = await coachSchool();
  if ("error" in ctx) return ctx;
  const { schoolId } = ctx;

  const students = parseStudentLines(String(formData.get("students") ?? ""));
  if (students.length === 0) return { error: "Type at least one student's name." };
  if (students.length > MAX_PER_PASTE) {
    return { error: `Add at most ${MAX_PER_PASTE} students at a time.` };
  }

  const admin = createAdminClient();
  const [{ data: school }, { count: used }] = await Promise.all([
    admin.from("schools").select("slug, student_seats").eq("id", schoolId).single(),
    admin
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("school_id", schoolId)
      .eq("role", "student")
      .eq("active", true),
  ]);
  if (!school) return { error: "School not found." };
  const remaining = school.student_seats - (used ?? 0);
  if (students.length > remaining) {
    return {
      error:
        remaining <= 0
          ? `All ${school.student_seats} student accounts are in use. Deactivate an account you no longer need, or contact DemiDec for more.`
          : `Only ${remaining} more student account${remaining === 1 ? "" : "s"} available. Remove some names, or contact DemiDec for more.`,
    };
  }

  // Pick usernames, avoiding ones already taken anywhere and within this batch.
  const bases = students.map((s) => baseUsername(s.displayName, school.slug));
  const { data: taken } = await admin
    .from("profiles")
    .select("username")
    .or([...new Set(bases)].map((b) => `username.like.${b}%`).join(","));
  const inUse = new Set((taken ?? []).map((t) => t.username));
  const pick = (base: string) => {
    for (let n = 1; n < 1000; n++) {
      const name = n === 1 ? base : `${base}${n}`;
      if (!inUse.has(name)) {
        inUse.add(name);
        return name;
      }
    }
    return null;
  };

  const slips: LoginSlip[] = [];
  for (const [i, s] of students.entries()) {
    const username = pick(bases[i]);
    if (!username) return partial(slips, `Couldn't find a free username for ${s.displayName}.`);
    const password = generateStudentPassword();

    const { data: created, error } = await admin.auth.admin.createUser({
      email: usernameToEmail(username),
      password,
      email_confirm: true,
      user_metadata: { display_name: s.displayName },
    });
    if (error || !created.user) {
      return partial(slips, `Couldn't create ${s.displayName}: ${error?.message ?? "unknown error"}`);
    }

    // The seat-limit trigger checks this update in the database.
    const { error: profileError } = await admin
      .from("profiles")
      .update({
        role: "student",
        school_id: schoolId,
        display_name: s.displayName,
        username,
        grade_level: s.grade,
        active: true,
      })
      .eq("id", created.user.id);
    if (profileError) {
      await admin.auth.admin.deleteUser(created.user.id);
      return partial(
        slips,
        profileError.message.includes("seat limit")
          ? "Your school ran out of student accounts."
          : `Couldn't set up ${s.displayName}: ${profileError.message}`,
      );
    }
    slips.push({ displayName: s.displayName, username, password });
  }

  revalidatePath("/coach/students");
  return { slips };
}

// If a batch stops partway, the accounts already made still exist, so return
// their slips along with the error rather than losing their passwords.
function partial(slips: LoginSlip[], message: string): CreateStudentsResult {
  revalidatePath("/coach/students");
  if (slips.length === 0) return { error: message };
  return {
    slips,
    warning: `${message} The ${slips.length} account${slips.length === 1 ? "" : "s"} before that ${slips.length === 1 ? "was" : "were"} created, and ${slips.length === 1 ? "its slip is" : "their slips are"} below.`,
  };
}

export async function resetStudentPasswordAction(
  studentId: string,
): Promise<ActionResult<{ slip: LoginSlip }>> {
  const ctx = await coachSchool();
  if ("error" in ctx) return ctx;
  const student = await ownStudent(ctx.schoolId, studentId);
  if (!student || !student.username) return { error: "Student not found." };

  const password = generateStudentPassword();
  const admin = createAdminClient();
  const { error } = await admin.auth.admin.updateUserById(studentId, { password });
  if (error) return { error: error.message };
  return {
    slip: {
      displayName: student.display_name ?? student.username,
      username: student.username,
      password,
    },
  };
}

export async function setStudentActiveAction(
  studentId: string,
  active: boolean,
): Promise<ActionResult<{ ok: true }>> {
  const ctx = await coachSchool();
  if ("error" in ctx) return ctx;
  const student = await ownStudent(ctx.schoolId, studentId);
  if (!student) return { error: "Student not found." };

  const admin = createAdminClient();
  if (active) {
    // Profile first: the seat-limit trigger may refuse it.
    const { error } = await admin.from("profiles").update({ active: true }).eq("id", studentId);
    if (error) {
      return {
        error: error.message.includes("seat limit")
          ? "All of your school's student accounts are in use. Deactivate another one first."
          : error.message,
      };
    }
    await admin.auth.admin.updateUserById(studentId, { ban_duration: "none" });
  } else {
    await admin.auth.admin.updateUserById(studentId, { ban_duration: BAN_FOREVER });
    const { error } = await admin.from("profiles").update({ active: false }).eq("id", studentId);
    if (error) return { error: error.message };
  }

  revalidatePath("/coach/students");
  return { ok: true };
}
