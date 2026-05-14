# DemiDec subscriber portal

Next.js (App Router) + Supabase + Vercel rebuild of the DemiDec subscriber download site.

## Stack

- Next.js 16 (App Router, Turbopack)
- React 19
- Tailwind CSS v4
- shadcn/ui (base-ui based)
- Supabase: Auth, Postgres, Storage
- TypeScript

## Quickstart

### 1. Install Docker Desktop (required for `supabase start`)

The Supabase CLI runs Postgres + GoTrue + Storage locally via Docker.

### 2. Install deps

```
npm install
```

### 3. Start the local Supabase stack

```
npx supabase start
```

This prints API URL, anon key, and service role key. Copy them into `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>
SUPABASE_SERVICE_ROLE_KEY=<service role key>
NEXT_PUBLIC_PURCHASING_ENABLED=false
```

The first `supabase start` applies all migrations in `supabase/migrations/` and runs `supabase/seed.sql`.

### 4. Create an admin user

Sign up via Supabase Studio (http://127.0.0.1:54323) or:

```sql
-- Run in Supabase Studio → SQL editor
update public.profiles set role = 'admin' where id = '<user uuid>';
```

The signup trigger creates a profile with role = 'student' by default.

### 5. Run the app

```
npm run dev
```

Visit http://localhost:3000 → login with the admin account → land on `/admin/dashboard`.

## Project layout

```
app/
  login/                    Unified login page
  forgot-password/          Password reset
  admin/
    dashboard/              Stat tiles
    curriculum/             Materials list with filters
    curriculum/[id]/        Edit material + manage files
    years/                  Year activation panel
  coach/
    dashboard/              School info + active subscriptions
  student/
    dashboard/              Stub
lib/
  supabase/
    server.ts               Server Component / Route Handler client
    client.ts               Browser client
    middleware.ts           Session refresh + role gate
    admin.ts                Service-role client for privileged operations
  auth.ts                   getCurrentUser / requireRole helpers
  database.types.ts         Hand-written DB types
supabase/
  migrations/               Schema + RLS + storage
  seed.sql                  Local dev seed data
  config.toml               Supabase CLI config
middleware.ts               Auth + role-based redirects
components/
  portal-shell.tsx          Top nav + sign-out used by all role layouts
  ui/                       shadcn components
```

## Migrations

Add a new migration:

```
npx supabase migration new <name>
```

Reset local DB (drops everything, replays migrations + seed):

```
npx supabase db reset
```

Push migrations to a hosted project:

```
npx supabase link --project-ref <ref>
npx supabase db push
```

## Roles & access

| Role    | Lands on                | Sees                                                       |
| ------- | ----------------------- | ---------------------------------------------------------- |
| admin   | `/admin/dashboard`      | All admin panels                                           |
| coach   | `/coach/dashboard`      | School subscription materials; controls student access     |
| student | `/student/dashboard`    | Only materials the coach has enabled for the school        |

The middleware reads `profiles.role` and redirects unauthorized users away. RLS on every table enforces the same rules at the database level — the UI is a convenience, the DB is the boundary.

## What's built

- Schema + RLS for all 14 spec tables
- Private `materials` storage bucket (admin-only direct access; subscribers get signed URLs)
- Email/password auth with auto-profile creation
- Role-aware middleware
- Login + forgot-password pages
- Admin curriculum: paginated list, filters, create/edit/delete material, file upload + reorder
- Admin years panel
- Coach + student dashboard stubs

## What's not yet built

- Coach-facing materials browser + per-school visibility toggles
- Student-facing materials browser
- Coach student-account management
- Admin: schools/coaches, subscriptions, bundles, mail lists, history pages
- Stripe checkout (orders table + RLS exist; UI is not yet wired)
- Signed URL download flow with audit logging

## Deploying

Vercel + a hosted Supabase project. Set the same env vars in Vercel's project settings. `supabase db push` to apply migrations to the hosted DB.
