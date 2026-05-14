import { requireRole } from "@/lib/auth";
import { PortalShell, type NavLink } from "@/components/portal-shell";

const links: NavLink[] = [
  { href: "/coach/dashboard", label: "Dashboard" },
  { href: "/coach/materials", label: "Materials" },
  { href: "/coach/student-login", label: "Student login" },
];

export default async function CoachLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireRole(["coach", "admin"]);
  return (
    <PortalShell user={user} brand="DemiDec" links={links}>
      {children}
    </PortalShell>
  );
}
