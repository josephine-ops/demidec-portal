-- Mail list membership management. Email sending is out of scope for this build.

create table public.mail_lists (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  created_at timestamptz not null default now()
);

create table public.mail_list_members (
  id uuid primary key default gen_random_uuid(),
  mail_list_id uuid not null references public.mail_lists(id) on delete cascade,
  email text not null,
  school_id uuid references public.schools(id) on delete set null,
  subscribed_at timestamptz not null default now(),
  unsubscribed_at timestamptz,
  unique (mail_list_id, email)
);

create index mail_list_members_list_idx on public.mail_list_members (mail_list_id);
create index mail_list_members_school_idx on public.mail_list_members (school_id);

alter table public.mail_lists enable row level security;
alter table public.mail_list_members enable row level security;
