import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

// Landing point for links in Supabase emails (invite, password reset).
// The email templates link here with a one-time token hash, which works in
// any browser, unlike the code exchange that needs the requesting browser's
// cookie. A valid token signs the person in; then they choose a password.
const ALLOWED_TYPES: EmailOtpType[] = ["invite", "recovery", "magiclink", "email"];

export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;

  const fail = () => {
    const to = url.clone();
    to.pathname = "/login";
    to.search = "?error=link";
    return NextResponse.redirect(to);
  };

  if (!tokenHash || !type || !ALLOWED_TYPES.includes(type)) return fail();

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
  if (error) return fail();

  const to = url.clone();
  to.pathname = type === "invite" || type === "recovery" ? "/set-password" : "/";
  to.search = "";
  return NextResponse.redirect(to);
}
