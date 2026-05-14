# DemiDec subscriber portal

Read [`README.md`](./README.md) for setup. Read [`AGENTS.md`](./AGENTS.md) for repo-wide agent conventions.

## Architecture quick-ref

- Auth + role gating happens in two places:
  1. `middleware.ts` — coarse redirects so the wrong role never sees the page shell
  2. RLS in `supabase/migrations/20260508120009_rls.sql` — the ground truth; the UI is allowed to lie but Postgres won't
- `lib/auth.ts` exposes `getCurrentUser` / `requireUser` / `requireRole` for Server Components
- `lib/supabase/server.ts` and `client.ts` wrap `@supabase/ssr` for SSR-safe sessions
- `lib/supabase/admin.ts` returns a service-role client; only import from server-only code that has already verified the caller is an admin

## When editing the schema

Add a new migration via `npx supabase migration new <name>`. Migrations are append-only — never edit a committed migration file. After changing schema, regenerate types:

```
npx supabase gen types typescript --local > lib/database.types.ts
```

`lib/database.types.ts` is currently hand-written; switch to the generated file once the local Supabase is running.

## Conventions

- shadcn/ui in this project is base-ui (not Radix) under the hood. Use `render={<Element />}` instead of `asChild`.
- Server actions live next to the page they serve (e.g. `app/admin/curriculum/actions.ts`). They `requireRole(...)` and return `{ error }` or the success payload.
- Supabase relational selects (`years(year), subjects(name)`) must be a single string literal — concatenated strings break the type-level parser.
- Storage path convention: `{year}/{subject_slug}/{material_id}/{filename}`.
