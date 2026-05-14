"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  addMailListMemberAction,
  setMemberSubscriptionAction,
  removeMailListMemberAction,
} from "../actions";

const NO_SCHOOL = "__none__";

interface Member {
  id: string;
  email: string;
  schoolName: string | null;
  subscribed: boolean;
  subscribedAt: string;
  unsubscribedAt: string | null;
}

interface Props {
  listId: string;
  members: Member[];
  schools: { id: string; name: string }[];
}

export function MembersPanel({ listId, members, schools }: Props) {
  return (
    <div className="space-y-4">
      <AddMemberForm listId={listId} schools={schools} />

      <div className="rounded-md border bg-white dark:bg-zinc-950">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Email</TableHead>
              <TableHead>School</TableHead>
              <TableHead>Subscribed</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {members.map((m) => (
              <MemberRow key={m.id} listId={listId} member={m} />
            ))}
            {members.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="py-8 text-center text-sm text-muted-foreground"
                >
                  No members yet.
                </TableCell>
              </TableRow>
            ) : null}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function AddMemberForm({
  listId,
  schools,
}: {
  listId: string;
  schools: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    if (formData.get("school_id") === NO_SCHOOL) {
      formData.set("school_id", "");
    }
    startTransition(async () => {
      const result = await addMailListMemberAction(listId, formData);
      if ("error" in result) toast.error(result.error);
      else {
        toast.success("Member added");
        router.refresh();
      }
    });
  }

  return (
    <form
      action={handleSubmit}
      className="grid grid-cols-1 gap-3 rounded-md border bg-white p-4 sm:grid-cols-4 dark:bg-zinc-950"
    >
      <div className="space-y-1 sm:col-span-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" required />
      </div>
      <div className="space-y-1">
        <Label htmlFor="school_id">School (optional)</Label>
        <Select
          name="school_id"
          defaultValue={NO_SCHOOL}
          items={{
            [NO_SCHOOL]: "—",
            ...Object.fromEntries(schools.map((s) => [s.id, s.name])),
          }}
        >
          <SelectTrigger id="school_id">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NO_SCHOOL}>—</SelectItem>
            {schools.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex items-end">
        <Button type="submit" disabled={pending}>
          {pending ? "Adding…" : "Add"}
        </Button>
      </div>
    </form>
  );
}

function MemberRow({
  listId,
  member,
}: {
  listId: string;
  member: Member;
}) {
  const router = useRouter();
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [pending, startTransition] = useTransition();

  function toggleSubscription() {
    startTransition(async () => {
      const result = await setMemberSubscriptionAction(
        member.id,
        !member.subscribed,
        listId,
      );
      if ("error" in result) toast.error(result.error);
      else router.refresh();
    });
  }

  function handleRemove() {
    if (!confirmRemove) {
      setConfirmRemove(true);
      setTimeout(() => setConfirmRemove(false), 3000);
      return;
    }
    startTransition(async () => {
      const result = await removeMailListMemberAction(member.id, listId);
      if ("error" in result) toast.error(result.error);
      else {
        toast.success("Member removed");
        router.refresh();
      }
    });
  }

  return (
    <TableRow>
      <TableCell className="font-medium">{member.email}</TableCell>
      <TableCell className="text-sm text-muted-foreground">
        {member.schoolName ?? "—"}
      </TableCell>
      <TableCell className="text-sm text-muted-foreground">
        {new Date(member.subscribedAt).toLocaleDateString()}
      </TableCell>
      <TableCell>
        {member.subscribed ? (
          <Badge>Active</Badge>
        ) : (
          <Badge variant="outline">Unsubscribed</Badge>
        )}
      </TableCell>
      <TableCell className="text-right">
        <div className="flex justify-end gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={toggleSubscription}
            disabled={pending}
          >
            {member.subscribed ? "Unsubscribe" : "Resubscribe"}
          </Button>
          <Button
            type="button"
            variant={confirmRemove ? "destructive" : "ghost"}
            size="sm"
            onClick={handleRemove}
            disabled={pending}
          >
            {confirmRemove ? "Confirm" : "Remove"}
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}
