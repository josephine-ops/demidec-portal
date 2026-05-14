# Going live

Step-by-step for putting the portal on the internet as a subdomain of `demidec.com` while the existing `/demidisc/` site keeps running.

Estimated total time: **~90 minutes** the first time, most of it waiting for Supabase to provision the database and Vercel to do its first deploy. You'll need to bounce between four web dashboards (GitHub, Supabase, Vercel, and your DNS host) plus one HostPapa file edit.

---

## Before you start

You'll need accounts on three services. Sign up for each before you begin so you're not interrupted mid-flow.

| Service | Why | Cost |
|---|---|---|
| [GitHub](https://github.com) | Hosts the source code; Vercel deploys from it. | Free |
| [Supabase](https://supabase.com) | Production database, auth, file storage. | Free tier is plenty to start. |
| [Vercel](https://vercel.com) | Hosts the Next.js app. | Free tier (Hobby) is fine for a soft launch. |

You'll also need:

- **HostPapa access** — to edit the existing demidec.com home page when you're ready to link to the new portal.
- **DNS access for demidec.com** — to add one CNAME record pointing the subdomain at Vercel. Usually this is in HostPapa's cPanel under **Zone Editor**, but if demidec.com's nameservers were ever changed away from HostPapa (to Cloudflare, GoDaddy, etc.), DNS lives there instead. Check before you start.
- **Supabase CLI installed locally** — you already have it via `npx supabase`. Nothing extra to install.

---

## Step 1 — Push the code to GitHub

From the project folder in PowerShell:

```
git add .
git commit -m "Initial portal commit"
```

Then on github.com, click **New repository** (top right). Name it something like `demidec-portal`. Make it **Private**. Don't initialize with a README or .gitignore — the repo already has those.

GitHub will show you a "push existing repo" snippet. Run those two commands from your project folder. The last line is:

```
git push -u origin main
```

When that finishes, refresh github.com and you should see all the files.

---

## Step 2 — Create the production Supabase project

1. Sign in to [supabase.com](https://supabase.com) → **New project**.
2. Pick the org you want, name the project (e.g., `demidec-portal-prod`), and **save the database password somewhere** — Supabase shows it once.
3. Pick a region close to your users (US-West if most of your customers are in California).
4. Click **Create new project**. Provisioning takes ~2 minutes.

When it's ready, go to **Project Settings → API**. You'll see two values you need:

- **Publishable key** (`sb_publishable_...`) — for `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- **Secret key** (`sb_secret_...`) — for `SUPABASE_SERVICE_ROLE_KEY`

Also note the **Project URL** (looks like `https://xyzabc.supabase.co`) — that's `NEXT_PUBLIC_SUPABASE_URL`.

Keep this tab open.

---

## Step 3 — Push the database schema to Supabase

From the project folder in PowerShell:

```
npx supabase login
```

That opens a browser to authorize the CLI with your Supabase account.

Then link the local project to the new prod project:

```
npx supabase link --project-ref <ref>
```

Replace `<ref>` with the project reference from the Supabase URL (the part before `.supabase.co`).

Then apply all migrations:

```
npx supabase db push
```

This runs every file in `supabase/migrations/` against the production database in order. Should take 10-15 seconds.

**Important:** `supabase db push` does NOT run `seed.sql`. The seed file has reference data (subjects, resource types, the 2026-2027 SKU catalog, the Free sample leads mail list). For production you need to either:

**Option A — run the seed manually.** Open the Supabase dashboard → **SQL Editor** → paste the contents of `supabase/seed.sql` and run it.

**Option B — skip seed for now and enter data through admin UI later.** Subjects and resource types are required for new materials, but you can enter them by hand from the dashboard once you're admin (see [Step 7](#step-7--create-your-admin-account)).

I'd do Option A — it's a 30-second copy/paste and you start with everything you need.

---

## Step 4 — Create the Vercel project

1. Sign in to [vercel.com](https://vercel.com).
2. Click **Add New → Project**.
3. **Import** the GitHub repo you created in Step 1.
4. Vercel auto-detects "Next.js" — leave the framework preset alone.
5. **Don't deploy yet.** Expand **Environment Variables** and add three:

| Name | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | the Project URL from Step 2 |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | the publishable key from Step 2 |
| `SUPABASE_SERVICE_ROLE_KEY` | the secret key from Step 2 (mark this as **"Secret"** if Vercel offers that toggle) |

6. Click **Deploy**.

First deploy takes 1-2 minutes. When it's done you'll see a URL like `demidec-portal-abc123.vercel.app` — click it to confirm it loads. It will redirect to `/login` (because you're not signed in).

---

## Step 5 — Add the custom subdomain

Decide on a subdomain. I suggest something signaling "beta" or "new" so it's clear this is a soft launch:

- `portal.demidec.com`
- `try.demidec.com`
- `subscribers.demidec.com`
- `newportal.demidec.com`

Pick one. In Vercel:

1. Open your project → **Settings → Domains**.
2. Click **Add**, type your chosen subdomain (e.g., `try.demidec.com`), click **Add**.
3. Vercel shows you the DNS record to create — usually a CNAME pointing the subdomain at `cname.vercel-dns.com`. Copy what it says.

Now add the DNS record in whatever manages your DNS:

- **If it's HostPapa cPanel**: cPanel → **Zone Editor** → click the demidec.com domain → **Add Record** → Type: CNAME, Name: `try` (just the subdomain prefix), Record: `cname.vercel-dns.com.` → **Save**.
- **If it's somewhere else** (Cloudflare, GoDaddy): the process is similar — add a CNAME with the subdomain prefix pointing at the Vercel target.

DNS propagation usually takes 5-30 minutes. Once it's done, Vercel's domain page will show a green check next to the subdomain. Visit `https://try.demidec.com` (HTTPS is automatic via Vercel) and you should see the login page.

---

## Step 6 — Configure Supabase Auth for production

Supabase needs to know what URL your app lives at so confirmation/reset emails point to the right place.

1. In Supabase: **Authentication → URL Configuration**.
2. Set **Site URL** to `https://try.demidec.com` (or whatever subdomain you chose).
3. Under **Redirect URLs**, add `https://try.demidec.com/**` (the `**` lets sub-paths match).
4. Click **Save**.

Optional: configure **SMTP** so password reset emails come from your domain. Defaults to Supabase's sender; works fine but recipients see a Supabase address.

---

## Step 7 — Create your admin account

The portal doesn't have a signup page for staff yet, so admin accounts are created through Supabase's dashboard:

1. Supabase → **Authentication → Users → Add user**.
2. Email + password. Toggle **Auto Confirm User** on so the account skips email verification.
3. Click **Create**. A profile row gets created automatically with role `student` (the default).
4. Now promote yourself: Supabase → **SQL Editor**, run:

   ```sql
   update public.profiles
   set role = 'admin'
   where id = (select id from auth.users where email = 'your-email@example.com');
   ```

5. Visit `https://try.demidec.com/login`, sign in, and you'll land on `/admin/dashboard`.

---

## Step 8 — Smoke test

Spend 10 minutes clicking around as the admin:

1. Go to **Years**, confirm 2026 is there (seeded).
2. Go to **Curriculum**, create a test material, upload a small PDF, mark it Headline.
3. Go to **Schools**, create a test school, set up the student login, add a subscription.
4. Go to **Bundles**, create a small test bundle that includes the resource type of your test material.
5. Sign out, sign in as the test student username + password.
6. Confirm you see the test material under **Materials** and can download it.
7. Try `/signup` (in an incognito window) — confirm the order form loads and a sample submission produces a working invoice PDF.
8. Try `/free-sample` — flag a material `is_free_sample=true` first, then submit your email, confirm the download starts.

If any of those fail, fix in dev, push to GitHub, Vercel will auto-deploy.

---

## Step 9 — Link from demidec.com

You're now ready to put the link on the main site.

1. Log in to HostPapa.
2. Open the file manager (or use FTP) and locate the page with the existing **Login** button. Likely `index.html` or `index.php` in `public_html/`.
3. Edit that file. **Don't remove the existing /demidisc/ link** — keep it alongside the new one, so anyone who hits the old flow still gets there during the transition.

   Add something like:

   ```html
   <a href="https://try.demidec.com">Try our new portal (beta)</a>
   ```

   next to the existing login button.

4. Save the file. Refresh demidec.com in a browser to confirm.

---

## Step 10 — When you're ready to cut over fully

After you've watched the new portal handle real traffic for a few weeks and you're confident it's stable:

1. On demidec.com, update the main **Login** button to point at `https://try.demidec.com` directly (or whatever subdomain).
2. Optional: replace `/demidisc/` with a redirect page that points users at the new portal.
3. Optional: rename the subdomain. In Vercel **Domains**, add `portal.demidec.com` (the permanent name); both subdomains can be active at once. After a transition period, remove the beta one.

DNS, Vercel, and Supabase are all "set and forget" once configured — you'll only revisit them to rotate keys, scale up, or change DNS later.

---

## Day-to-day after launch

- **Deploying a code change**: push to `main` on GitHub. Vercel auto-deploys (~1 minute).
- **Adding a new admin**: same as Step 7 (Supabase dashboard, then SQL update).
- **A coach can't see materials they should**: check the school has a subscription, the bundle covers the material's resource type, and the material is flagged as Headline.
- **Backups**: Supabase free tier keeps automatic daily backups for 7 days. For longer retention, upgrade to Pro, or export periodically via `npx supabase db dump`.
- **Cost forecast**: Free tier covers up to 500 MB of database, 1 GB of file storage, and 50,000 monthly active users. If you grow past that, Pro is $25/mo per project on Supabase and $20/mo per seat on Vercel Pro.

If something breaks and you can't tell why, the first place to look is Vercel's **Deployments → [latest] → Logs** — runtime errors land there with full stack traces.
