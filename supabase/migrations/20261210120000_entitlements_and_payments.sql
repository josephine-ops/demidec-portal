-- Per-product access and Stripe card payments.
--
-- Until now a school's access came from one bundle per year, and a bundle was
-- a list of resource types. That can't express what the order form sells
-- (e.g. "Super Quiz Relays and Science Flashcards, but not Cram Kits"). From
-- here on:
--   * every catalog item lists the product codes it grants (a bundle grants
--     its components; a single item grants itself, e.g. 26SCF -> SCF);
--   * every material carries the product code it belongs to;
--   * school_entitlements records which codes a school owns for which year.
-- The old bundle/subscription path keeps working alongside it.

-- ---------- catalog: what each item grants ----------
alter table public.order_form_items
  add column grants text[] not null default '{}';

comment on column public.order_form_items.grants is
  'Product codes this item unlocks. Empty means the SKU minus its two-digit year prefix (26SCF -> SCF).';

update public.order_form_items set grants = array['RGP','PGP','WBP','CKP','FQP','SEP','LEP','CEP']
  where sku_code = '26PACA';
update public.order_form_items set grants = array['SCF','SSF','LLF','ECF','ARF','MUF']
  where sku_code = '26FC8K';
update public.order_form_items set grants = array['PPT','SQR','COMP','JEP','MLT','IT','SQCK','ET']
  where sku_code = '26CBK';

-- ---------- materials: which product each belongs to ----------
alter table public.materials
  add column product_code text;

create index materials_product_code_idx on public.materials (product_code);

-- ---------- what each school owns ----------
create table public.school_entitlements (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  year_id uuid not null references public.years(id) on delete restrict,
  product_code text not null,
  order_request_id uuid references public.order_requests(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (school_id, year_id, product_code)
);

create index school_entitlements_school_year_idx
  on public.school_entitlements (school_id, year_id);

alter table public.school_entitlements enable row level security;

create policy "school_entitlements: members read own school"
  on public.school_entitlements for select
  to authenticated
  using (school_id = public.current_school_id());

create policy "school_entitlements: admins all"
  on public.school_entitlements for all
  using (public.is_admin())
  with check (public.is_admin());

-- A school can read a material if its old-style subscription covers it OR it
-- holds an entitlement for that material's product code and year.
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

-- ---------- order requests: payment and approval state ----------
alter table public.order_requests
  add column status text not null default 'submitted' check (
    status in ('submitted', 'awaiting_payment', 'paid', 'approved', 'cancelled')
  ),
  add column stripe_checkout_session_id text unique,
  add column stripe_payment_intent_id text,
  add column amount_paid_cents int,
  add column paid_at timestamptz,
  add column school_id uuid references public.schools(id) on delete set null,
  add column approved_at timestamptz,
  add column approved_by uuid references public.profiles(id) on delete set null;

create index order_requests_status_idx on public.order_requests (status);
