import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/lib/database.types";

const PUBLIC_PATHS = [
  "/login",
  "/forgot-password",
  "/signup",
  "/free-sample",
  "/api/order-request",
  "/api/stripe/webhook",
  "/auth/confirm",
];

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const isPublic = PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  if (!user && !isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role, active")
      .eq("id", user.id)
      .single();

    // Signed in, but the account has no profile or was deactivated by a
    // coach: allow public pages only, and explain on the login page.
    const role = profile?.active ? profile.role : undefined;
    if (!role) {
      if (isPublic) return response;
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.search = "?error=inactive";
      return NextResponse.redirect(url);
    }

    if (pathname === "/" || pathname === "/login") {
      const url = request.nextUrl.clone();
      url.pathname = roleHome(role);
      url.searchParams.delete("next");
      return NextResponse.redirect(url);
    }

    if (pathname.startsWith("/admin") && role !== "admin") {
      return NextResponse.redirect(new URL(roleHome(role), request.url));
    }
    if (pathname.startsWith("/coach") && role !== "coach" && role !== "admin") {
      return NextResponse.redirect(new URL(roleHome(role), request.url));
    }
    if (pathname.startsWith("/student") && role !== "student" && role !== "admin") {
      return NextResponse.redirect(new URL(roleHome(role), request.url));
    }
  }

  return response;
}

function roleHome(role: string | null | undefined): string {
  switch (role) {
    case "admin":
      return "/admin/dashboard";
    case "coach":
      return "/coach/dashboard";
    case "student":
      return "/student/dashboard";
    default:
      return "/login";
  }
}
