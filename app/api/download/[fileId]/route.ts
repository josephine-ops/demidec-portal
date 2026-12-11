import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { stampLine, stampPdf } from "@/lib/pdf-stamp";

// Links expire within minutes; the browser follows them at once.
const SIGNED_URL_TTL_SECONDS = 120;

// Downloads allowed per account per hour, to slow bulk downloading.
// A coach grabbing a whole season's materials stays well under this.
const HOURLY_LIMIT = { coach: 150, student: 60 } as const;

// Stamped copies are stored per school per day, so repeat downloads the
// same day reuse one stamping pass. They live under this prefix in the
// private materials bucket and can be cleared out at any time.
const STAMPED_PREFIX = "_stamped";

export const maxDuration = 120;

export async function GET(
  request: Request,
  { params }: { params: Promise<{ fileId: string }> },
) {
  const { fileId } = await params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(new URL(request.url).pathname)}`, request.url));
  }

  // RLS decides access (admins all; coaches what the school bought;
  // students only PDFs their coach turned on). No row means no access.
  const supabase = await createClient();
  const { data: file } = await supabase
    .from("files")
    .select("id, filename, storage_path, material_id, file_type")
    .eq("id", fileId)
    .maybeSingle();
  if (!file) return new Response("Not found", { status: 404 });

  const admin = createAdminClient();

  if (user.role !== "admin") {
    const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { count } = await admin
      .from("download_log")
      .select("id", { count: "exact", head: true })
      .eq("profile_id", user.id)
      .gte("downloaded_at", since);
    if ((count ?? 0) >= HOURLY_LIMIT[user.role]) {
      return new Response(
        "You've downloaded a lot of files in the last hour. Please wait a little while and try again.",
        { status: 429, headers: { "Retry-After": "900", "Content-Type": "text/plain; charset=utf-8" } },
      );
    }
  }

  // Admins get the original file; everyone else gets PDFs stamped with
  // their school's name and today's date.
  let path = file.storage_path;
  let stamped = false;
  if (file.file_type === "pdf" && user.role !== "admin" && user.schoolId) {
    const result = await stampedCopy(admin, file, user.schoolId);
    if ("path" in result) {
      path = result.path;
      stamped = true;
    } else {
      // Don't lock a paying school out over a file pdf-lib can't parse;
      // serve the original and leave a trail to fix the file.
      console.error(`PDF stamping failed for file ${file.id}: ${result.error}`);
    }
  }

  const { data: signed, error } = await admin.storage
    .from("materials")
    .createSignedUrl(path, SIGNED_URL_TTL_SECONDS, { download: file.filename });
  if (error || !signed) {
    return new Response("Couldn't prepare the download. Please try again.", { status: 500 });
  }

  await admin.from("download_log").insert({
    profile_id: user.id,
    school_id: user.schoolId,
    material_id: file.material_id,
    file_id: file.id,
    stamped,
  });

  const response = NextResponse.redirect(signed.signedUrl);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

async function stampedCopy(
  admin: ReturnType<typeof createAdminClient>,
  file: { id: string; storage_path: string },
  schoolId: string,
): Promise<{ path: string } | { error: string }> {
  const now = new Date();
  const day = now.toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" }); // YYYY-MM-DD
  const path = `${STAMPED_PREFIX}/${schoolId}/${day}/${file.id}.pdf`;
  const bucket = admin.storage.from("materials");

  const { data: exists } = await bucket.exists(path);
  if (exists) return { path };

  const [{ data: school }, { data: original, error: dlError }] = await Promise.all([
    admin.from("schools").select("name").eq("id", schoolId).single(),
    bucket.download(file.storage_path),
  ]);
  if (dlError || !original) return { error: `download: ${dlError?.message ?? "no data"}` };

  try {
    const bytes = await stampPdf(await original.arrayBuffer(), stampLine(school?.name ?? "your school", now));
    const { error: upError } = await bucket.upload(path, bytes, {
      contentType: "application/pdf",
      upsert: true,
    });
    if (upError) return { error: `upload: ${upError.message}` };
    return { path };
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
}
