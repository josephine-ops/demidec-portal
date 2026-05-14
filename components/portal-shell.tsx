import Link from "next/link";
import { logoutAction } from "@/app/login/actions";
import { Button } from "@/components/ui/button";
import type { CurrentUser } from "@/lib/auth";

export interface NavLink {
  href: string;
  label: string;
}

interface PortalShellProps {
  user: CurrentUser;
  brand: string;
  links: NavLink[];
  children: React.ReactNode;
}

export function PortalShell({ user, brand, links, children }: PortalShellProps) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between border-b bg-white px-6 py-3 dark:bg-zinc-950">
        <div className="flex items-center gap-8">
          <Link href={links[0]?.href ?? "/"} className="text-sm font-semibold">
            {brand}
          </Link>
          <nav className="flex items-center gap-1 text-sm">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-md px-3 py-1.5 text-muted-foreground hover:bg-zinc-100 hover:text-foreground dark:hover:bg-zinc-900"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground">
            {user.displayName ?? user.email} · {user.role}
          </span>
          <form action={logoutAction}>
            <Button type="submit" variant="ghost" size="sm">
              Sign out
            </Button>
          </form>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">{children}</main>
    </div>
  );
}
