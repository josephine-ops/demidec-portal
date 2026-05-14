"use client";

import { StudentLoginForm } from "@/components/student-login-form";
import { setStudentLoginAction } from "../actions";

interface Props {
  schoolId: string;
  existingUsername: string | null;
  schoolSlug: string;
}

export function StudentLoginPanel({
  schoolId,
  existingUsername,
  schoolSlug,
}: Props) {
  return (
    <StudentLoginForm
      existingUsername={existingUsername}
      suggestedUsername={schoolSlug}
      onSubmit={(formData) => setStudentLoginAction(schoolId, formData)}
    />
  );
}
