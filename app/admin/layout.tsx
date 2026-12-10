import { requireRole } from "@/lib/auth";
import { PortalShell, type NavLink } from "@/components/portal-shell";

const links: NavLink[] = [
  { href: "/admin/dashboard", label: "Dashboard" },
  { href: "/admin/curriculum", label: "Curriculum" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/schools", label: "Schools" },
  { href: "/admin/bundles", label: "Bundles" },
  { href: "/admin/years", label: "Years" },
  { href: "/admin/mail-lists", label: "Mail lists" },
  { href: "/admin/history", label: "History" },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireRole("admin");
  return (
    <PortalShell user={user} brand="DemiDec Admin" links={links}>
      {children}
    </PortalShell>
  );
}
