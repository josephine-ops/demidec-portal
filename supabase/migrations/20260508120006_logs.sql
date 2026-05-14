-- Download history for the admin audit log

create table public.download_log (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles(id) on delete set null,
  material_id uuid references public.materials(id) on delete set null,
  file_id uuid references public.files(id) on delete set null,
  downloaded_at timestamptz not null default now()
);

create index download_log_profile_idx on public.download_log (profile_id);
create index download_log_material_idx on public.download_log (material_id);
create index download_log_downloaded_at_idx on public.download_log (downloaded_at desc);

alter table public.download_log enable row level security;
