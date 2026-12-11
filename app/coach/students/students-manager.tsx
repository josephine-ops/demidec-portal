"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  createStudentsAction,
  resetStudentPasswordAction,
  setStudentActiveAction,
  type LoginSlip,
} from "./actions";

interface Student {
  id: string;
  displayName: string;
  username: string;
  grade: string | null;
  active: boolean;
}

interface Props {
  students: Student[];
  remaining: number;
  loginUrl: string;
  schoolName: string;
}

export function StudentsManager({ students, remaining, loginUrl, schoolName }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [slips, setSlips] = useState<LoginSlip[]>([]);
  const [text, setText] = useState("");

  function create() {
    const formData = new FormData();
    formData.set("students", text);
    startTransition(async () => {
      const result = await createStudentsAction(formData);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      setSlips(result.slips);
      setText("");
      if (result.warning) toast.error(result.warning);
      else toast.success(`Created ${result.slips.length} account${result.slips.length === 1 ? "" : "s"}.`);
      router.refresh();
    });
  }

  function reset(student: Student) {
    startTransition(async () => {
      const result = await resetStudentPasswordAction(student.id);
      if ("error" in result) toast.error(result.error);
      else {
        setSlips([result.slip]);
        toast.success(`New password made for ${student.displayName}.`);
      }
    });
  }

  function setActive(student: Student, active: boolean) {
    startTransition(async () => {
      const result = await setStudentActiveAction(student.id, active);
      if ("error" in result) toast.error(result.error);
      else {
        toast.success(`${student.displayName} ${active ? "reactivated" : "deactivated"}.`);
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-8">
      {slips.length > 0 ? (
        <section className="space-y-3 rounded-md border border-amber-300 bg-amber-50 p-4 dark:bg-amber-950/20">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium">
              Print or copy these now. Passwords aren&apos;t shown again; if one
              gets lost, make a new one with &ldquo;New password&rdquo;.
            </p>
            <div className="flex gap-2">
              <Button type="button" onClick={() => window.print()}>
                Print login slips
              </Button>
              <Button type="button" variant="outline" onClick={() => setSlips([])}>
                Done
              </Button>
            </div>
          </div>
          <div className="print-area grid gap-3 sm:grid-cols-2">
            {slips.map((s) => (
              <div
                key={s.username}
                className="break-inside-avoid rounded-md border border-dashed bg-white p-3 text-sm text-black"
              >
                <p className="font-semibold">{s.displayName}</p>
                <p className="text-xs text-zinc-600">
                  DemiDec Portal{schoolName ? ` · ${schoolName}` : ""}
                </p>
                <p className="mt-2">
                  Sign in at <span className="font-mono">{loginUrl}</span>
                </p>
                <p>
                  Username: <span className="font-mono font-semibold">{s.username}</span>
                </p>
                <p>
                  Password: <span className="font-mono font-semibold">{s.password}</span>
                </p>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className="space-y-2 rounded-md border bg-white p-4 dark:bg-zinc-950">
        <h2 className="font-semibold">Add students</h2>
        <Label htmlFor="students" className="text-sm font-normal text-muted-foreground">
          One student per line. A first name and last initial is enough. To
          record a grade, add it after a comma, like &ldquo;Maria G, 11&rdquo;.
        </Label>
        <textarea
          id="students"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={6}
          placeholder={"Maria G, 11\nJames T, 12\nPriya S"}
          className="w-full rounded-md border border-input bg-transparent px-3 py-2 font-mono text-sm"
        />
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" onClick={create} disabled={pending || !text.trim() || remaining === 0}>
            {pending ? "Creating…" : "Create accounts"}
          </Button>
          <span className="text-sm text-muted-foreground">
            {remaining === 0
              ? "No accounts left. Deactivate one, or email contact@demidec.com for more."
              : `${remaining} account${remaining === 1 ? "" : "s"} left.`}
          </span>
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="font-semibold">Your students</h2>
        {students.length === 0 ? (
          <p className="text-sm text-muted-foreground">No student accounts yet.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Username</TableHead>
                <TableHead>Grade</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {students.map((s) => (
                <TableRow key={s.id} className={s.active ? "" : "text-muted-foreground"}>
                  <TableCell>{s.displayName}</TableCell>
                  <TableCell className="font-mono text-xs">{s.username}</TableCell>
                  <TableCell>{s.grade ?? "—"}</TableCell>
                  <TableCell>
                    <Badge variant={s.active ? "secondary" : "outline"}>
                      {s.active ? "Active" : "Deactivated"}
                    </Badge>
                  </TableCell>
                  <TableCell className="space-x-2 text-right">
                    {s.active ? (
                      <>
                        <Button size="sm" variant="outline" disabled={pending} onClick={() => reset(s)}>
                          New password
                        </Button>
                        <Button size="sm" variant="outline" disabled={pending} onClick={() => setActive(s, false)}>
                          Deactivate
                        </Button>
                      </>
                    ) : (
                      <Button size="sm" variant="outline" disabled={pending} onClick={() => setActive(s, true)}>
                        Reactivate
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>
    </div>
  );
}
