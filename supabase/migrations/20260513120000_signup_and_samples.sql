-- Order form catalog (SKUs the order form lists), order request log, and a
-- per-material flag for materials that can be downloaded as a free sample
-- without an account.

create table public.order_form_items (
  id uuid primary key default gen_random_uuid(),
  sku_code text not null,
  year text not null,
  name text not null,
  description text,
  category text not null check (
    category in ('bundle', 'curriculum_booster', 'core_learning', 'flashcards')
  ),
  online_price_cents int not null,
  cardstock_price_cents int,
  cardstock_shipping_cents int not null default 0,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (year, sku_code)
);

create index order_form_items_year_idx on public.order_form_items (year);
create index order_form_items_category_idx on public.order_form_items (category);

alter table public.order_form_items enable row level security;

create policy "order_form_items: public read active"
  on public.order_form_items for select
  to anon, authenticated
  using (is_active = true);

create policy "order_form_items: admins all"
  on public.order_form_items for all
  using (public.is_admin())
  with check (public.is_admin());

-- Captures what an unauthenticated visitor submitted via the signup form.
-- The actual order fulfillment happens via emailed PDF + manual processing,
-- but we keep the structured submission so admin has searchable history.
create table public.order_requests (
  id uuid primary key default gen_random_uuid(),
  coach_name text not null,
  coach_school_email text,
  coach_home_email text,
  second_coach_name text,
  second_coach_school_email text,
  second_coach_home_email text,
  school_name text not null,
  phone text,
  street text,
  city text,
  state text,
  zip text,
  payment_method text check (
    payment_method in ('check', 'po', 'credit_card')
  ),
  line_items jsonb not null default '[]'::jsonb,
  subtotal_cents int not null default 0,
  shipping_cents int not null default 0,
  tax_cents int not null default 0,
  card_fee_cents int not null default 0,
  total_cents int not null default 0,
  submitted_at timestamptz not null default now()
);

create index order_requests_submitted_idx on public.order_requests (submitted_at desc);

alter table public.order_requests enable row level security;

create policy "order_requests: anon insert"
  on public.order_requests for insert
  to anon, authenticated
  with check (true);

create policy "order_requests: admins all"
  on public.order_requests for all
  using (public.is_admin())
  with check (public.is_admin());

-- Materials marked as free samples are downloadable by anyone after they
-- give an email on /free-sample. The flag is admin-managed.
alter table public.materials
  add column is_free_sample boolean not null default false;

create index materials_is_free_sample_idx on public.materials (is_free_sample)
  where is_free_sample = true;
