import { requireUser } from "@/lib/auth";
import { SetPasswordForm } from "./set-password-form";

// Reached from an invite or password-reset email (via /auth/confirm, which
// signs the person in), or by a signed-in user who wants a new password.
export default async function SetPasswordPage() {
  const user = await requireUser();
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 px-4 dark:bg-zinc-950">
      <div className="w-full max-w-sm space-y-6 rounded-lg border bg-white p-8 shadow-sm dark:bg-zinc-900">
        <div className="space-y-1 text-center">
          <h1 className="text-2xl font-semibold tracking-tight">Choose a password</h1>
          <p className="text-sm text-muted-foreground">
            For {user.email ?? "your account"}
          </p>
        </div>
        <SetPasswordForm />
      </div>
    </div>
  );
}

export const dynamic = "force-dynamic";
