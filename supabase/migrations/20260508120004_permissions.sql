-- Coach-controlled, school-wide visibility toggles for student access

create table public.coach_student_permissions (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  material_id uuid not null references public.materials(id) on delete cascade,
  is_enabled boolean not null default false,
  set_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now(),
  unique (school_id, material_id)
);

create index coach_student_permissions_school_idx on public.coach_student_permissions (school_id);
create index coach_student_permissions_material_idx on public.coach_student_permissions (material_id);

create trigger coach_student_permissions_touch_updated_at
  before update on public.coach_student_permissions
  for each row execute function public.touch_updated_at();

alter table public.coach_student_permissions enable row level security;
