import { LoginForm } from "./login-form";

interface PageProps {
  searchParams: Promise<{ next?: string; error?: string }>;
}

export default async function LoginPage({ searchParams }: PageProps) {
  const { next, error } = await searchParams;
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 px-4 dark:bg-zinc-950">
      <div className="w-full max-w-sm space-y-6 rounded-lg border bg-white p-8 shadow-sm dark:bg-zinc-900">
        <div className="space-y-1 text-center">
          <h1 className="text-2xl font-semibold tracking-tight">DemiDec Portal</h1>
          <p className="text-sm text-muted-foreground">Sign in to your account</p>
        </div>
        {error === "link" ? (
          <p className="rounded-md bg-amber-50 p-3 text-sm dark:bg-amber-950/30" role="alert">
            That email link has expired or was already used. Use
            &ldquo;Forgot?&rdquo; below to get a new one.
          </p>
        ) : null}
        {error === "inactive" ? (
          <p className="rounded-md bg-amber-50 p-3 text-sm dark:bg-amber-950/30" role="alert">
            This account has been deactivated. Ask your coach if you think
            that&apos;s a mistake.
          </p>
        ) : null}
        <LoginForm next={next} />
      </div>
    </div>
  );
}
