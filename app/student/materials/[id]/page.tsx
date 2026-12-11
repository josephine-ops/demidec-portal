import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export default async function StudentMaterialPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireRole("student");
  if (!user.schoolId) {
    return (
      <Card>
        <CardContent className="py-10 text-center">
          <p className="text-sm text-muted-foreground">
            Your account is not linked to a school yet.
          </p>
        </CardContent>
      </Card>
    );
  }

  const { id } = await params;
  const supabase = await createClient();

  const { data: material } = await supabase
    .from("materials")
    .select(
      "id, title, description, release_date, years(year), subjects(name), resource_types(name)",
    )
    .eq("id", id)
    .maybeSingle();

  if (!material) notFound();

  const { data: files } = await supabase
    .from("files")
    .select("id, filename, file_type, sort_order, uploaded_at")
    .eq("material_id", id)
    .in("file_type", ["pdf", "audio"])
    .order("sort_order")
    .order("uploaded_at");

  const year = (material.years as { year: number } | null)?.year;
  const subject = (material.subjects as { name: string } | null)?.name;
  const type = (material.resource_types as { name: string } | null)?.name;

  return (
    <div className="space-y-8">
      <div>
        <Button
          render={<Link href="/student/materials" />}
          variant="ghost"
          size="sm"
          className="-ml-3"
        >
          ← Materials
        </Button>
        <h1 className="mt-1 text-2xl font-semibold">{material.title}</h1>
        <div className="mt-2 flex flex-wrap gap-2">
          {year ? <Badge variant="secondary">{year}</Badge> : null}
          {subject ? <Badge variant="outline">{subject}</Badge> : null}
          {type ? <Badge variant="outline">{type}</Badge> : null}
          {material.release_date ? (
            <Badge variant="outline">
              Released {new Date(material.release_date).toLocaleDateString()}
            </Badge>
          ) : null}
        </div>
      </div>

      {material.description ? (
        <section>
          <p className="whitespace-pre-line text-sm text-muted-foreground">
            {material.description}
          </p>
        </section>
      ) : null}

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Files</h2>
        {(files ?? []).length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center">
              <p className="text-sm text-muted-foreground">
                No files attached yet.
              </p>
            </CardContent>
          </Card>
        ) : (
          <ul className="divide-y rounded-md border bg-white dark:bg-zinc-950">
            {(files ?? []).map((file) => (
              <li
                key={file.id}
                className="flex items-center justify-between gap-3 px-4 py-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Badge variant="secondary" className="uppercase">
                    {file.file_type}
                  </Badge>
                  <span className="truncate text-sm">{file.filename}</span>
                </div>
                <Button
                  render={<a href={`/api/download/${file.id}`} />}
                  variant="outline"
                  size="sm"
                >
                  Download
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export const dynamic = "force-dynamic";
