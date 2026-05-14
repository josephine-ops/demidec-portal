import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { BundleEditForm } from "./bundle-edit-form";
import { DeleteBundleButton } from "./delete-bundle-button";

export default async function BundleEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: bundle }, { data: resourceTypes }] = await Promise.all([
    supabase
      .from("bundles")
      .select("id, name, description, resource_type_ids")
      .eq("id", id)
      .maybeSingle(),
    supabase.from("resource_types").select("id, name").order("sort_order"),
  ]);

  if (!bundle) notFound();

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between">
        <div>
          <Button
            render={<Link href="/admin/bundles" />}
            variant="ghost"
            size="sm"
            className="-ml-3"
          >
            ← Bundles
          </Button>
          <h1 className="mt-1 text-2xl font-semibold">{bundle.name}</h1>
        </div>
        <DeleteBundleButton id={bundle.id} />
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Details</h2>
        <BundleEditForm
          bundle={bundle}
          resourceTypes={resourceTypes ?? []}
        />
      </section>
    </div>
  );
}

export const dynamic = "force-dynamic";
