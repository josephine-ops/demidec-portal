import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

const SIGNED_URL_TTL_SECONDS = 300;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ fileId: string }> },
) {
  const { fileId } = await params;
  const user = await requireUser();

  const supabase = await createClient();

  // RLS scopes this to files the caller has access to (admin all, coach via
  // subscription, student via enabled csp toggle). A null result here means
  // either the file doesn't exist or the caller isn't allowed to see it —
  // either way, 404 is the right answer.
  const { data: file } = await supabase
    .from("files")
    .select("id, filename, storage_path, material_id")
    .eq("id", fileId)
    .maybeSingle();

  if (!file) {
    return new Response("Not found", { status: 404 });
  }

  const admin = createAdminClient();
  const { data: signed, error } = await admin.storage
    .from("materials")
    .createSignedUrl(file.storage_path, SIGNED_URL_TTL_SECONDS, {
      download: file.filename,
    });

  if (error || !signed) {
    return new Response("Failed to generate download URL", { status: 500 });
  }

  await supabase.from("download_log").insert({
    profile_id: user.id,
    material_id: file.material_id,
    file_id: file.id,
  });

  redirect(signed.signedUrl);
}
