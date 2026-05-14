import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { ListEditForm } from "./list-edit-form";
import { DeleteListButton } from "./delete-list-button";
import { MembersPanel } from "./members-panel";

export default async function MailListDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: list }, { data: members }, { data: schools }] = await Promise.all([
    supabase
      .from("mail_lists")
      .select("id, name, description, created_at")
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("mail_list_members")
      .select("id, email, school_id, subscribed_at, unsubscribed_at")
      .eq("mail_list_id", id)
      .order("subscribed_at", { ascending: false }),
    supabase.from("schools").select("id, name").order("name"),
  ]);

  if (!list) notFound();

  const schoolNameById = new Map((schools ?? []).map((s) => [s.id, s.name]));

  const memberRows = (members ?? []).map((m) => ({
    id: m.id,
    email: m.email,
    schoolName: m.school_id ? schoolNameById.get(m.school_id) ?? null : null,
    subscribed: !m.unsubscribed_at,
    subscribedAt: m.subscribed_at,
    unsubscribedAt: m.unsubscribed_at,
  }));

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between">
        <div>
          <Button
            render={<Link href="/admin/mail-lists" />}
            variant="ghost"
            size="sm"
            className="-ml-3"
          >
            ← Mail lists
          </Button>
          <h1 className="mt-1 text-2xl font-semibold">{list.name}</h1>
        </div>
        <DeleteListButton id={list.id} />
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Details</h2>
        <ListEditForm list={list} />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Members</h2>
        <p className="text-sm text-muted-foreground">
          Add by email. Linking to a school is optional and used when filtering
          for school-specific sends.
        </p>
        <MembersPanel
          listId={list.id}
          members={memberRows}
          schools={schools ?? []}
        />
      </section>
    </div>
  );
}

export const dynamic = "force-dynamic";
