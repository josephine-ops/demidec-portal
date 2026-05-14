import { ForgotPasswordForm } from "./forgot-password-form";

export default function ForgotPasswordPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 px-4 dark:bg-zinc-950">
      <div className="w-full max-w-sm space-y-6 rounded-lg border bg-white p-8 shadow-sm dark:bg-zinc-900">
        <div className="space-y-1 text-center">
          <h1 className="text-2xl font-semibold tracking-tight">Reset password</h1>
          <p className="text-sm text-muted-foreground">
            We&apos;ll email you a link to set a new password.
          </p>
        </div>
        <ForgotPasswordForm />
      </div>
    </div>
  );
}
