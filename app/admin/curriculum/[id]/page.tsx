import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { MaterialEditForm } from "./material-edit-form";
import { FileManager } from "./file-manager";
import { DeleteMaterialButton } from "./delete-material-button";

export default async function MaterialEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: material }, { data: years }, { data: subjects }, { data: resourceTypes }] =
    await Promise.all([
      supabase
        .from("materials")
        .select(
          "id, year_id, subject_id, resource_type_id, title, description, is_headline, is_free_sample, product_code, release_date, created_at, updated_at",
        )
        .eq("id", id)
        .single(),
      supabase.from("years").select("id, year").order("year", { ascending: false }),
      supabase.from("subjects").select("id, name, slug").order("sort_order"),
      supabase.from("resource_types").select("id, name").order("sort_order"),
    ]);

  if (!material) notFound();

  const { data: files } = await supabase
    .from("files")
    .select("id, filename, storage_path, file_type, sort_order, uploaded_at")
    .eq("material_id", id)
    .order("sort_order")
    .order("uploaded_at");

  const subject = (subjects ?? []).find((s) => s.id === material.subject_id);
  const year = (years ?? []).find((y) => y.id === material.year_id);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <Button
            render={<Link href="/admin/curriculum" />}
            variant="ghost"
            size="sm"
            className="-ml-3"
          >
            ← Curriculum
          </Button>
          <h1 className="mt-1 text-2xl font-semibold">{material.title}</h1>
        </div>
        <DeleteMaterialButton id={material.id} />
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Details</h2>
        <MaterialEditForm
          material={material}
          years={years ?? []}
          subjects={subjects ?? []}
          resourceTypes={resourceTypes ?? []}
        />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Files</h2>
        <FileManager
          materialId={material.id}
          year={year?.year ?? null}
          subjectSlug={subject?.slug ?? null}
          files={files ?? []}
        />
      </section>
    </div>
  );
}
