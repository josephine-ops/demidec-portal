"use client";

import { StudentLoginForm } from "@/components/student-login-form";
import { coachSetStudentLoginAction } from "./actions";

interface Props {
  existingUsername: string | null;
  schoolSlug: string;
}

export function CoachStudentLoginPanel({
  existingUsername,
  schoolSlug,
}: Props) {
  return (
    <StudentLoginForm
      existingUsername={existingUsername}
      suggestedUsername={schoolSlug}
      onSubmit={coachSetStudentLoginAction}
    />
  );
}
