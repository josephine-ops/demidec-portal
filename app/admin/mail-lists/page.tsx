import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { NewMailListForm } from "./new-list-form";

export default async function MailListsPage() {
  const supabase = await createClient();

  const [{ data: lists }, { data: members }] = await Promise.all([
    supabase
      .from("mail_lists")
      .select("id, name, description, created_at")
      .order("name"),
    supabase
      .from("mail_list_members")
      .select("mail_list_id, unsubscribed_at"),
  ]);

  // Aggregate counts in memory — mail_list_members is admin-facing and stays
  // small enough that two queries beats one-per-list round-trips.
  const counts = new Map<string, { subscribed: number; unsubscribed: number }>();
  for (const m of members ?? []) {
    const bucket = counts.get(m.mail_list_id) ?? {
      subscribed: 0,
      unsubscribed: 0,
    };
    if (m.unsubscribed_at) bucket.unsubscribed++;
    else bucket.subscribed++;
    counts.set(m.mail_list_id, bucket);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Mail lists</h1>
        <p className="text-sm text-muted-foreground">
          Membership only — actual sending happens elsewhere. Use this to keep a
          source-of-truth for who has opted in.
        </p>
      </div>

      <NewMailListForm />

      <div className="rounded-md border bg-white dark:bg-zinc-950">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Description</TableHead>
              <TableHead className="text-right">Subscribed</TableHead>
              <TableHead className="text-right">Unsubscribed</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(lists ?? []).map((list) => {
              const c = counts.get(list.id) ?? { subscribed: 0, unsubscribed: 0 };
              return (
                <TableRow key={list.id}>
                  <TableCell className="font-medium">
                    <Link
                      href={`/admin/mail-lists/${list.id}`}
                      className="hover:underline"
                    >
                      {list.name}
                    </Link>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {list.description ?? "—"}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {c.subscribed}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {c.unsubscribed}
                  </TableCell>
                </TableRow>
              );
            })}
            {(lists ?? []).length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={4}
                  className="py-8 text-center text-sm text-muted-foreground"
                >
                  No mail lists yet. Create one above.
                </TableCell>
              </TableRow>
            ) : null}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

export const dynamic = "force-dynamic";
