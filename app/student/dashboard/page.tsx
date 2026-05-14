import { requireRole } from "@/lib/auth";

export default async function StudentDashboard() {
  const user = await requireRole(["student", "admin"]);
  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-semibold">
        Welcome, {user.displayName ?? user.email}
      </h1>
      <p className="text-sm text-muted-foreground">
        Browse materials your coach has enabled for your school.
      </p>
    </div>
  );
}
