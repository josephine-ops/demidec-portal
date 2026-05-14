"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import type { UserRole } from "@/lib/database.types";
import {
  assignMemberByEmailAction,
  updateMemberRoleAction,
  unassignMemberAction,
} from "../actions";

interface Member {
  id: string;
  email: string | null;
  displayName: string | null;
  role: UserRole;
}

interface Props {
  schoolId: string;
  members: Member[];
}

export function MembersPanel({ schoolId, members }: Props) {
  return (
    <div className="space-y-4">
      <AddMemberForm schoolId={schoolId} />

      <div className="rounded-md border bg-white dark:bg-zinc-950">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {members.map((m) => (
              <MemberRow key={m.id} schoolId={schoolId} member={m} />
            ))}
            {members.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={4}
                  className="py-8 text-center text-sm text-muted-foreground"
                >
                  No members yet. Add one using the form above.
                </TableCell>
              </TableRow>
            ) : null}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function AddMemberForm({ schoolId }: { schoolId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await assignMemberByEmailAction(schoolId, formData);
      if ("error" in result) toast.error(result.error);
      else {
        toast.success("Member assigned");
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
        <Label htmlFor="email">User email</Label>
        <Input id="email" name="email" type="email" required />
      </div>
      <div className="space-y-1">
        <Label htmlFor="role">Role</Label>
        <Select name="role" defaultValue="coach">
          <SelectTrigger id="role">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="coach">Coach</SelectItem>
            <SelectItem value="student">Student</SelectItem>
            <SelectItem value="admin">Admin</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="flex items-end">
        <Button type="submit" disabled={pending}>
          {pending ? "Assigning…" : "Assign"}
        </Button>
      </div>
    </form>
  );
}

function MemberRow({
  schoolId,
  member,
}: {
  schoolId: string;
  member: Member;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function changeRole(role: string | null) {
    if (!role || role === member.role) return;
    startTransition(async () => {
      const result = await updateMemberRoleAction(
        member.id,
        role as UserRole,
        schoolId,
      );
      if ("error" in result) toast.error(result.error);
      else {
        toast.success("Role updated");
        router.refresh();
      }
    });
  }

  function unassign() {
    startTransition(async () => {
      const result = await unassignMemberAction(member.id, schoolId);
      if ("error" in result) toast.error(result.error);
      else {
        toast.success("Member removed");
        router.refresh();
      }
    });
  }

  return (
    <TableRow>
      <TableCell className="font-medium">{member.displayName ?? "—"}</TableCell>
      <TableCell className="text-sm text-muted-foreground">
        {member.email ?? "—"}
      </TableCell>
      <TableCell>
        <Select value={member.role} onValueChange={changeRole}>
          <SelectTrigger className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="coach">Coach</SelectItem>
            <SelectItem value="student">Student</SelectItem>
            <SelectItem value="admin">Admin</SelectItem>
          </SelectContent>
        </Select>
      </TableCell>
      <TableCell className="text-right">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={unassign}
          disabled={pending}
        >
          Unassign
        </Button>
      </TableCell>
    </TableRow>
  );
}
