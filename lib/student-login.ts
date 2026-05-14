// Helpers for the shared-student-login scheme.
//
// Students log in with a short username (e.g. "lincolnhigh"). Supabase Auth
// requires an email under the hood, so we map each username to a synthetic
// address under a reserved-by-RFC domain that never routes. Admins/coaches
// keep using real emails; the login action detects which is which.

export const STUDENT_USERNAME_DOMAIN = "students.demidec.invalid";

const USERNAME_PATTERN = /^[a-z0-9][a-z0-9_-]{1,31}$/;

export function looksLikeEmail(input: string): boolean {
  return input.includes("@");
}

export function isValidUsername(input: string): boolean {
  return USERNAME_PATTERN.test(input);
}

export function usernameToEmail(username: string): string {
  return `${username.trim().toLowerCase()}@${STUDENT_USERNAME_DOMAIN}`;
}

export function emailToUsername(email: string | null | undefined): string | null {
  if (!email) return null;
  const suffix = `@${STUDENT_USERNAME_DOMAIN}`;
  return email.toLowerCase().endsWith(suffix)
    ? email.slice(0, -suffix.length).toLowerCase()
    : null;
}

export function isStudentLoginEmail(email: string | null | undefined): boolean {
  return emailToUsername(email) !== null;
}
