-- Materials and their associated files

create table public.materials (
  id uuid primary key default gen_random_uuid(),
  year_id uuid not null references public.years(id) on delete restrict,
  subject_id uuid not null references public.subjects(id) on delete restrict,
  resource_type_id uuid not null references public.resource_types(id) on delete restrict,
  title text not null,
  description text,
  is_headline boolean not null default false,
  release_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.files (
  id uuid primary key default gen_random_uuid(),
  material_id uuid not null references public.materials(id) on delete cascade,
  filename text not null,
  storage_path text not null,
  file_type text not null check (file_type in ('pdf', 'docx', 'other')),
  sort_order int not null default 0,
  uploaded_at timestamptz not null default now()
);

create index materials_year_idx on public.materials (year_id);
create index materials_subject_idx on public.materials (subject_id);
create index materials_resource_type_idx on public.materials (resource_type_id);
create index materials_headline_idx on public.materials (is_headline);
create index files_material_idx on public.files (material_id);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger materials_touch_updated_at
  before update on public.materials
  for each row execute function public.touch_updated_at();

alter table public.materials enable row level security;
alter table public.files enable row level security;
