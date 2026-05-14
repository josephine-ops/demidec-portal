import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { FreeSampleForm } from "./form";

export default async function FreeSamplePage() {
  // Service-role read — this page is anonymous; RLS on materials/files would
  // otherwise block visitors from seeing samples at all.
  const admin = createAdminClient();

  const { data: materials } = await admin
    .from("materials")
    .select(
      "id, title, description, subjects(name), resource_types(name), files(id)",
    )
    .eq("is_free_sample", true)
    .order("title");

  const samples = (materials ?? [])
    .filter((m) => Array.isArray(m.files) && m.files.length > 0)
    .map((m) => ({
      id: m.id,
      title: m.title,
      description: m.description,
      subjectName: (m.subjects as { name: string } | null)?.name ?? null,
      resourceTypeName:
        (m.resource_types as { name: string } | null)?.name ?? null,
    }));

  return (
    <div className="mx-auto flex min-h-screen max-w-2xl flex-col gap-8 px-6 py-12">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold">Try a free DemiDec sample</h1>
        <p className="text-sm text-muted-foreground">
          Pick one of our sample materials and we&apos;ll email you a link to
          download it right now. No credit card, no account needed.
        </p>
      </header>

      <FreeSampleForm samples={samples} />

      <footer className="border-t pt-6 text-sm text-muted-foreground">
        Ready to order the full curriculum?{" "}
        <Link href="/signup" className="text-primary hover:underline">
          Get a quote and order form →
        </Link>
      </footer>
    </div>
  );
}

export const dynamic = "force-dynamic";
