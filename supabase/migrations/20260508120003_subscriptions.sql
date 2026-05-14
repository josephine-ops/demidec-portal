-- Bundles and per-school subscriptions

create table public.bundles (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  resource_type_ids uuid[] not null default '{}'
);

create table public.school_subscriptions (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  bundle_id uuid references public.bundles(id) on delete set null,
  year_id uuid not null references public.years(id) on delete restrict,
  custom_material_ids uuid[] not null default '{}',
  notes text,
  created_at timestamptz not null default now(),
  unique (school_id, year_id)
);

create index school_subscriptions_school_idx on public.school_subscriptions (school_id);
create index school_subscriptions_year_idx on public.school_subscriptions (year_id);

alter table public.bundles enable row level security;
alter table public.school_subscriptions enable row level security;
