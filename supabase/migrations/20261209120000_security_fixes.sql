-- Security fixes from the 2026-12-09 review.

-- 1. New accounts can no longer choose their own role or school.
--
-- The old trigger copied role and school_id from raw_user_meta_data, which
-- the person signing up controls: anyone could call auth.signUp() with the
-- public anon key and data {"role": "admin"} and become an admin. Every new
-- user now starts as a student with no school, which can read nothing. The
-- app's account-creation actions already set the real role and school on the
-- profile row with the service-role client right after creating the user,
-- and admins assign coaches from the Schools page.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, school_id, role, display_name)
  values (
    new.id,
    null,
    'student',
    coalesce(nullif(new.raw_user_meta_data->>'display_name', ''), new.email)
  );
  return new;
end;
$$;

-- 2. Students only see materials their school has actually bought.
--
-- A coach can write coach_student_permissions rows for any material_id
-- through the API, because the table's policy checks only the school. Before
-- this change a student's access depended on that row alone, so a coach
-- could unlock any year's or bundle's materials for their students. The
-- student check now also requires the school's subscription.
create or replace function public.student_has_material_access(p_material_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.school_has_material_access(p_material_id)
    and exists (
      select 1
      from public.coach_student_permissions p
      join public.profiles me on me.id = auth.uid()
      where p.material_id = p_material_id
        and p.school_id = me.school_id
        and p.is_enabled = true
    );
$$;

-- Coaches may only toggle materials their school is subscribed to.
drop policy if exists "csp: coaches write own school" on public.coach_student_permissions;
create policy "csp: coaches write own school"
  on public.coach_student_permissions for all
  using (
    public.current_role() = 'coach'
    and school_id = public.current_school_id()
  )
  with check (
    public.current_role() = 'coach'
    and school_id = public.current_school_id()
    and public.school_has_material_access(material_id)
  );

-- 3. Order requests are written only by the server.
--
-- The signup form's server action inserts with the service-role client after
-- recomputing prices from the catalog. The open anon insert policy let anyone
-- write rows straight through the API with made-up totals.
drop policy if exists "order_requests: anon insert" on public.order_requests;
