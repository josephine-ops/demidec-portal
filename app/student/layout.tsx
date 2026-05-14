import { requireRole } from "@/lib/auth";
import { PortalShell, type NavLink } from "@/components/portal-shell";

const links: NavLink[] = [
  { href: "/student/dashboard", label: "Dashboard" },
  { href: "/student/materials", label: "Materials" },
];

export default async function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireRole(["student", "admin"]);
  return (
    <PortalShell user={user} brand="DemiDec" links={links}>
      {children}
    </PortalShell>
  );
}
