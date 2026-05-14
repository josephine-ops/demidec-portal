-- Core lookup tables: years, subjects, resource_types

create table public.years (
  id uuid primary key default gen_random_uuid(),
  year int not null unique,
  is_active boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  sort_order int not null default 0
);

create table public.resource_types (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  sort_order int not null default 0
);

create index years_is_active_idx on public.years (is_active) where is_active;
create index subjects_sort_order_idx on public.subjects (sort_order);
create index resource_types_sort_order_idx on public.resource_types (sort_order);

alter table public.years enable row level security;
alter table public.subjects enable row level security;
alter table public.resource_types enable row level security;
