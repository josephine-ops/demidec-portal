"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import {
  uploadFileAction,
  deleteFileAction,
  reorderFileAction,
} from "./file-actions";

interface FileRow {
  id: string;
  filename: string;
  storage_path: string;
  file_type: string;
  sort_order: number;
  uploaded_at: string;
}

interface Props {
  materialId: string;
  year: number | null;
  subjectSlug: string | null;
  files: FileRow[];
}

export function FileManager({ materialId, year, subjectSlug, files }: Props) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, startUpload] = useTransition();

  const canUpload = year !== null && subjectSlug !== null;

  function handleSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.set("file", file);
    startUpload(async () => {
      const result = await uploadFileAction(materialId, fd);
      if ("error" in result) toast.error(result.error);
      else {
        toast.success("Uploaded");
        router.refresh();
      }
      if (inputRef.current) inputRef.current.value = "";
    });
  }

  return (
    <div className="space-y-3 rounded-md border bg-white p-6 dark:bg-zinc-950">
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          {canUpload
            ? `Files upload to materials/${year}/${subjectSlug}/${materialId}/`
            : "Save year and subject before uploading files."}
        </p>
        <div>
          <Input
            ref={inputRef}
            type="file"
            accept=".pdf,.docx,.doc"
            onChange={handleSelect}
            disabled={!canUpload || uploading}
            className="hidden"
            id="file-input"
          />
          <Button
            type="button"
            disabled={!canUpload || uploading}
            onClick={() => inputRef.current?.click()}
          >
            {uploading ? "Uploading…" : "Upload file"}
          </Button>
        </div>
      </div>

      {files.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          No files yet.
        </p>
      ) : (
        <ul className="divide-y">
          {files.map((file, index) => (
            <FileItem
              key={file.id}
              file={file}
              isFirst={index === 0}
              isLast={index === files.length - 1}
              prevSort={files[index - 1]?.sort_order}
              nextSort={files[index + 1]?.sort_order}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function FileItem({
  file,
  isFirst,
  isLast,
  prevSort,
  nextSort,
}: {
  file: FileRow;
  isFirst: boolean;
  isLast: boolean;
  prevSort: number | undefined;
  nextSort: number | undefined;
}) {
  const router = useRouter();
  const [busy, startBusy] = useTransition();
  const [confirmDelete, setConfirmDelete] = useState(false);

  function move(direction: -1 | 1) {
    const target =
      direction === -1
        ? Math.min((prevSort ?? file.sort_order) - 1, file.sort_order - 1)
        : Math.max((nextSort ?? file.sort_order) + 1, file.sort_order + 1);
    startBusy(async () => {
      const result = await reorderFileAction(file.id, target);
      if ("error" in result) toast.error(result.error);
      else router.refresh();
    });
  }

  function handleDelete() {
    if (!confirmDelete) {
      setConfirmDelete(true);
      setTimeout(() => setConfirmDelete(false), 3000);
      return;
    }
    startBusy(async () => {
      const result = await deleteFileAction(file.id);
      if ("error" in result) toast.error(result.error);
      else {
        toast.success("File deleted");
        router.refresh();
      }
    });
  }

  return (
    <li className="flex items-center justify-between gap-3 py-3">
      <div className="flex min-w-0 items-center gap-3">
        <Badge variant="secondary" className="uppercase">
          {file.file_type}
        </Badge>
        <span className="truncate text-sm">{file.filename}</span>
      </div>
      <div className="flex items-center gap-1">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={busy || isFirst}
          onClick={() => move(-1)}
        >
          ↑
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={busy || isLast}
          onClick={() => move(1)}
        >
          ↓
        </Button>
        <Button
          type="button"
          variant={confirmDelete ? "destructive" : "ghost"}
          size="sm"
          disabled={busy}
          onClick={handleDelete}
        >
          {confirmDelete ? "Confirm" : "Delete"}
        </Button>
      </div>
    </li>
  );
}
