-- Stripe-backed orders. Built but disabled at the application layer behind a feature flag.

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete restrict,
  bundle_id uuid not null references public.bundles(id) on delete restrict,
  year_id uuid not null references public.years(id) on delete restrict,
  status text not null check (status in ('draft', 'pending', 'paid', 'cancelled')) default 'draft',
  stripe_session_id text unique,
  amount_cents int not null default 0,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create index orders_school_idx on public.orders (school_id);
create index orders_status_idx on public.orders (status);

alter table public.orders enable row level security;
