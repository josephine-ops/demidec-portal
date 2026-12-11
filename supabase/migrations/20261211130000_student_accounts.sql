-- Individual student accounts, replacing the single shared login per school.
--
-- Coaches create students (display name, optional grade; no email). Each
-- student signs in with a generated username, stored here and also encoded
-- in a synthetic auth email under students.demidec.invalid. Each school has
-- a number of student seats (30 by default; admins raise it when a school
-- buys more), enforced below in the database, not just in the app.

alter table public.schools
  add column student_seats integer not null default 30 check (student_seats >= 0);

alter table public.profiles
  add column username text unique
    check (username is null or username ~ '^[a-z0-9][a-z0-9_-]{1,31}$'),
  add column grade_level text
    check (grade_level is null or char_length(grade_level) <= 20),
  add column active boolean not null default true;

-- ---------- seat limit ----------
-- Runs whenever a profile becomes (or moves to) an active student at a
-- school. The advisory lock serializes concurrent creations for one school,
-- so two requests can't both take the last seat.
create or replace function public.enforce_student_seats()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  seats integer;
  used integer;
begin
  if new.role = 'student' and new.active and new.school_id is not null
     and (
       tg_op = 'INSERT'
       or old.role is distinct from 'student'
       or not old.active
       or old.school_id is distinct from new.school_id
     )
  then
    perform pg_advisory_xact_lock(hashtext('student_seats:' || new.school_id::text));
    select student_seats into seats from public.schools where id = new.school_id;
    select count(*) into used
      from public.profiles
      where school_id = new.school_id
        and role = 'student'
        and active
        and id <> new.id;
    if used >= coalesce(seats, 0) then
      raise exception 'student seat limit reached for this school'
        using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;

create trigger profiles_enforce_student_seats
  before insert or update on public.profiles
  for each row execute function public.enforce_student_seats();

-- ---------- deactivated accounts lose access at once ----------
-- Deactivating also bans the auth user (no new sign-ins), but an access
-- token already issued stays valid for up to an hour. These helpers back
-- every role- and school-based policy, so making them ignore inactive
-- profiles cuts that window to zero.
create or replace function public.current_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid() and active;
$$;

create or replace function public.current_school_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select school_id from public.profiles where id = auth.uid() and active;
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin' and active
  );
$$;

create or replace function public.school_has_material_access(p_material_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  with me as (
    select school_id from public.profiles where id = auth.uid() and active
  ),
  m as (
    select id, year_id, resource_type_id, product_code
    from public.materials where id = p_material_id
  )
  select exists (
    select 1
    from public.school_subscriptions ss
    join me on me.school_id = ss.school_id
    join m on m.year_id = ss.year_id
    left join public.bundles b on b.id = ss.bundle_id
    where m.resource_type_id = any (coalesce(b.resource_type_ids, '{}'::uuid[]))
       or m.id = any (ss.custom_material_ids)
  )
  or exists (
    select 1
    from public.school_entitlements e
    join me on me.school_id = e.school_id
    join m on m.year_id = e.year_id and m.product_code = e.product_code
  );
$$;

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
      join public.profiles me on me.id = auth.uid() and me.active
      where p.material_id = p_material_id
        and p.school_id = me.school_id
        and p.is_enabled = true
    );
$$;
