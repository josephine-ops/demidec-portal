-- Download log and file access for stamped downloads.
--
-- The download route now writes every log row itself with the service-role
-- client, adding the school and whether the PDF was stamped. Users can no
-- longer insert log rows directly through the API (they could have added
-- made-up rows for themselves). Coaches can read their own school's log,
-- which shows them what their students downloaded.

alter table public.download_log
  add column school_id uuid references public.schools(id) on delete set null,
  add column stamped boolean not null default false;

create index download_log_school_idx on public.download_log (school_id, downloaded_at desc);
create index download_log_profile_time_idx on public.download_log (profile_id, downloaded_at desc);

drop policy if exists "download_log: users insert own" on public.download_log;

create policy "download_log: coaches read own school"
  on public.download_log for select
  using (
    public.current_role() = 'coach'
    and school_id = public.current_school_id()
  );

-- Students get PDFs only (which are stamped); Word files are for coaches.
drop policy if exists "files: students read enabled" on public.files;
create policy "files: students read enabled"
  on public.files for select
  using (
    public.current_role() = 'student'
    and file_type = 'pdf'
    and public.student_has_material_access(material_id)
  );
