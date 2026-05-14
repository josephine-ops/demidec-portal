-- Row level security policies.
--
-- Conventions:
--   * admins always have full access (separate permissive policy per table).
--   * coaches read materials/files they have a subscription for; write coach_student_permissions for their school.
--   * students read materials/files only when coach_student_permissions.is_enabled = true.
--   * profile rows are readable by their owner; writable only by admins.

-- ---------- profiles ----------
create policy "profiles: users read own"
  on public.profiles for select
  using (id = auth.uid());

create policy "profiles: admins read all"
  on public.profiles for select
  using (public.is_admin());

create policy "profiles: admins write all"
  on public.profiles for all
  using (public.is_admin())
  with check (public.is_admin());

-- A coach should be able to see other profile rows belonging to their school
-- (so they can manage their student roster).
create policy "profiles: coach reads own school"
  on public.profiles for select
  using (
    public.current_role() = 'coach'
    and school_id = public.current_school_id()
  );

-- ---------- years ----------
create policy "years: authenticated read"
  on public.years for select
  to authenticated using (true);

create policy "years: admins write"
  on public.years for all
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- subjects ----------
create policy "subjects: authenticated read"
  on public.subjects for select
  to authenticated using (true);

create policy "subjects: admins write"
  on public.subjects for all
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- resource_types ----------
create policy "resource_types: authenticated read"
  on public.resource_types for select
  to authenticated using (true);

create policy "resource_types: admins write"
  on public.resource_types for all
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- schools ----------
create policy "schools: members read own school"
  on public.schools for select
  using (id = public.current_school_id());

create policy "schools: admins read all"
  on public.schools for select
  using (public.is_admin());

create policy "schools: admins write"
  on public.schools for all
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- materials ----------
create policy "materials: admins all"
  on public.materials for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "materials: coaches read subscribed"
  on public.materials for select
  using (
    public.current_role() = 'coach'
    and is_headline = true
    and public.school_has_material_access(id)
  );

create policy "materials: students read enabled"
  on public.materials for select
  using (
    public.current_role() = 'student'
    and is_headline = true
    and public.student_has_material_access(id)
  );

-- ---------- files ----------
create policy "files: admins all"
  on public.files for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "files: coaches read subscribed"
  on public.files for select
  using (
    public.current_role() = 'coach'
    and public.school_has_material_access(material_id)
  );

create policy "files: students read enabled"
  on public.files for select
  using (
    public.current_role() = 'student'
    and public.student_has_material_access(material_id)
  );

-- ---------- bundles ----------
create policy "bundles: authenticated read"
  on public.bundles for select
  to authenticated using (true);

create policy "bundles: admins write"
  on public.bundles for all
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- school_subscriptions ----------
create policy "school_subscriptions: members read own"
  on public.school_subscriptions for select
  using (school_id = public.current_school_id());

create policy "school_subscriptions: admins all"
  on public.school_subscriptions for all
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- coach_student_permissions ----------
create policy "csp: members read own school"
  on public.coach_student_permissions for select
  using (school_id = public.current_school_id());

create policy "csp: coaches write own school"
  on public.coach_student_permissions for all
  using (
    public.current_role() = 'coach'
    and school_id = public.current_school_id()
  )
  with check (
    public.current_role() = 'coach'
    and school_id = public.current_school_id()
  );

create policy "csp: admins all"
  on public.coach_student_permissions for all
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- orders ----------
create policy "orders: members read own school"
  on public.orders for select
  using (school_id = public.current_school_id());

create policy "orders: admins all"
  on public.orders for all
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- download_log ----------
create policy "download_log: users read own"
  on public.download_log for select
  using (profile_id = auth.uid());

create policy "download_log: admins all"
  on public.download_log for all
  using (public.is_admin())
  with check (public.is_admin());

-- Authenticated users may insert their own download events. The application
-- inserts these server-side after generating a signed URL.
create policy "download_log: users insert own"
  on public.download_log for insert
  to authenticated
  with check (profile_id = auth.uid());

-- ---------- mail_lists / mail_list_members ----------
create policy "mail_lists: admins all"
  on public.mail_lists for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "mail_list_members: admins all"
  on public.mail_list_members for all
  using (public.is_admin())
  with check (public.is_admin());
