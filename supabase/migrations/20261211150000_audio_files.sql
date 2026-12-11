-- Audio files (Music Listening Tests, competition music clips) are a file
-- type of their own, and students may play them as well as read PDFs.
-- Word files and slide decks stay coach-only.

alter table public.files drop constraint files_file_type_check;
alter table public.files
  add constraint files_file_type_check check (file_type in ('pdf', 'docx', 'audio', 'other'));

drop policy if exists "files: students read enabled" on public.files;
create policy "files: students read enabled"
  on public.files for select
  using (
    public.current_role() = 'student'
    and file_type in ('pdf', 'audio')
    and public.student_has_material_access(material_id)
  );
