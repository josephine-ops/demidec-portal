-- Helper functions used by RLS policies. SECURITY DEFINER avoids recursion when
-- the calling policy is itself on the profiles table.

create or replace function public.current_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.current_school_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select school_id from public.profiles where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;

-- True if the calling user's school has an active subscription covering the
-- given material. Either via bundle resource_type match, or custom_material_ids.
create or replace function public.school_has_material_access(p_material_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  with me as (
    select school_id from public.profiles where id = auth.uid()
  ),
  m as (
    select id, year_id, resource_type_id from public.materials where id = p_material_id
  )
  select exists (
    select 1
    from public.school_subscriptions ss
    join me on me.school_id = ss.school_id
    join m on m.year_id = ss.year_id
    left join public.bundles b on b.id = ss.bundle_id
    where m.resource_type_id = any (coalesce(b.resource_type_ids, '{}'::uuid[]))
       or m.id = any (ss.custom_material_ids)
  );
$$;

-- True if the calling user is a student whose coach has enabled the material
-- for the school.
create or replace function public.student_has_material_access(p_material_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.coach_student_permissions p
    join public.profiles me on me.id = auth.uid()
    where p.material_id = p_material_id
      and p.school_id = me.school_id
      and p.is_enabled = true
  );
$$;
