-- Private storage bucket for material files. Path convention:
--   {year}/{subject_slug}/{material_id}/{filename}
-- Reads happen via server-issued signed URLs only.

insert into storage.buckets (id, name, public)
values ('materials', 'materials', false)
on conflict (id) do nothing;

-- Admins manage objects directly. Everyone else gets file content only via
-- signed URLs generated server-side, so we do not need permissive read
-- policies on the bucket itself.
create policy "materials bucket: admins all"
  on storage.objects for all
  to authenticated
  using (bucket_id = 'materials' and public.is_admin())
  with check (bucket_id = 'materials' and public.is_admin());
