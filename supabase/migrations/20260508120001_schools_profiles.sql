-- Schools, profiles, and the trigger that creates a profile row on signup

create table public.schools (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  active_year_id uuid references public.years(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  school_id uuid references public.schools(id) on delete set null,
  role text not null check (role in ('admin', 'coach', 'student')),
  display_name text,
  created_at timestamptz not null default now()
);

create index profiles_school_id_idx on public.profiles (school_id);
create index profiles_role_idx on public.profiles (role);

alter table public.schools enable row level security;
alter table public.profiles enable row level security;

-- Auto-create a profile row when a new auth user is created.
-- Defaults to role = 'student' with no school; admin must promote/assign.
-- Optional metadata keys: role, school_id, display_name.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  meta_role text := nullif(new.raw_user_meta_data->>'role', '');
  meta_school uuid := nullif(new.raw_user_meta_data->>'school_id', '')::uuid;
  meta_display text := nullif(new.raw_user_meta_data->>'display_name', '');
begin
  insert into public.profiles (id, school_id, role, display_name)
  values (
    new.id,
    meta_school,
    coalesce(meta_role, 'student'),
    coalesce(meta_display, new.email)
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
