"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface Props {
  existingUsername: string | null;
  suggestedUsername: string;
  onSubmit: (
    formData: FormData,
  ) => Promise<{ ok: true } | { error: string }>;
}

export function StudentLoginForm({
  existingUsername,
  suggestedUsername,
  onSubmit,
}: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [username, setUsername] = useState(
    existingUsername ?? suggestedUsername,
  );

  function handleSubmit(formData: FormData) {
    formData.set("username", username);
    startTransition(async () => {
      const result = await onSubmit(formData);
      if ("error" in result) toast.error(result.error);
      else {
        toast.success(
          existingUsername ? "Student login updated" : "Student login created",
        );
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-4 rounded-md border bg-white p-4 dark:bg-zinc-950">
      {existingUsername ? (
        <p className="text-sm text-muted-foreground">
          Current student username:{" "}
          <span className="font-mono font-medium text-foreground">
            {existingUsername}
          </span>
          . Update the username, the password, or both. Leave the password
          blank to keep the current one.
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">
          No shared student login has been set up for this school yet. Pick a
          username (something students can remember) and a password.
        </p>
      )}

      <form
        action={handleSubmit}
        className="grid grid-cols-1 gap-3 sm:grid-cols-3"
      >
        <div className="space-y-1">
          <Label htmlFor="username">Username</Label>
          <Input
            id="username"
            name="username"
            value={username}
            onChange={(e) => setUsername(e.target.value.toLowerCase())}
            autoComplete="off"
            required
          />
          <p className="text-xs text-muted-foreground">
            Lowercase letters, numbers, dashes, underscores.
          </p>
        </div>
        <div className="space-y-1">
          <Label htmlFor="password">
            {existingUsername ? "New password (optional)" : "Password"}
          </Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={existingUsername ? undefined : 8}
            required={!existingUsername}
          />
          <p className="text-xs text-muted-foreground">At least 8 characters.</p>
        </div>
        <div className="flex items-end">
          <Button type="submit" disabled={pending}>
            {pending
              ? "Saving…"
              : existingUsername
                ? "Update student login"
                : "Create student login"}
          </Button>
        </div>
      </form>
    </div>
  );
}
