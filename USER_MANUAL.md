# DemiDec Portal — User Manual

A guide for the people who use the portal day to day. Three roles share the same site, but each sees a different part of it: **admins** (DemiDec staff) manage everything, **coaches** (school staff) decide what their students can see, and **students** download materials.

## Contents

- [Signing in](#signing-in)
- [For admins](#for-admins)
- [For coaches](#for-coaches)
- [For students](#for-students)
- [Public pages](#public-pages-no-account-required)

---

## Signing in

Open the portal in a browser and you'll land on the sign-in page.

- **Admins and coaches** sign in with their **email** and a password.
- **Students** sign in with their school's shared **username** (no `@`) and a password. The coach gives them these credentials.

Forgot your password? Click **Forgot?** on the sign-in screen. (This only works for admin and coach accounts — student passwords are reset by the coach or admin, not by email.)

After you sign in, you'll automatically land on the page that fits your role:
- Admin → **Admin dashboard**
- Coach → **Coach dashboard**
- Student → **Student materials**

The top of the screen shows a nav bar with the pages you can visit. Click **Sign out** on the right when you're done.

---

## For admins

The admin sees everything. Six sections in the top nav.

### Dashboard

Status tiles for the site. Use this as a landing page when you log in.

### Curriculum

This is where every PDF, slide deck, and worksheet lives.

#### Creating a new material

1. Click **New material**.
2. Fill in **Title**, then pick **Year**, **Subject**, and **Type** from the dropdowns.
3. Click **Create**. You'll land on the material's edit page.

#### Uploading files

On the material's edit page, scroll to **Files**.

1. Click **Upload file** and choose a PDF or .docx. Max size is 50 MB.
2. Once uploaded, the file appears in the list. Use the ↑ ↓ buttons to reorder. Use **Delete** to remove.

#### Headline materials (visibility)

A material is **hidden** by default. Coaches and students never see hidden materials, even if their school subscribes to the bundle.

To make a material visible:

1. Open the material's edit page.
2. Check **Headline (visible to subscribers)**.
3. Click **Save**.

A material can be "headline" without being downloadable yet — just make sure it has files uploaded before flipping the switch.

#### Free samples

A free-sample material is downloadable from `/free-sample` without an account. Visitors give an email and get a download link.

To mark a material as a free sample:

1. Open the material's edit page.
2. Check **Free sample (downloadable from /free-sample with no account)**.
3. Click **Save**. The material must have at least one file uploaded to be downloadable.

Free samples are completely independent of subscriptions. Anyone with the link can download.

#### Editing or deleting a material

Click the material's title from the Curriculum list. Edit fields and **Save**, or click **Delete material** (you'll need to click twice — once arms the button, once confirms).

### Schools

Each subscribing school has its own page where you manage subscriptions, the shared student login, and which staff members belong to it.

#### Creating a school

1. On the **Schools** page, fill in **Name**. The slug (a short URL-friendly name) auto-fills from the name; you can override it. Pick an **Active year**.
2. Click **Create school**. You land on the school's detail page.

#### Setting up a school for use — the order matters

A new school isn't usable until you've done all of these. The portal won't show errors if you skip steps; it'll just appear empty to coaches and students.

1. **Student login** — pick a username and password. Tell the coach.
2. **Subscriptions** — add at least one subscription pairing the school with a year and a bundle. Without a subscription, coaches can't see any materials.
3. **Members** — add the coach by email (they have to have signed up first; see below) and set their role to **coach**.

#### Student login

The shared login that all students at this school use.

1. Type a username (lowercase letters, numbers, dashes only).
2. Type a password (at least 8 characters).
3. Click **Create student login**.

To rotate the password later: type a new password and click **Update student login**. Leave the password blank if you only want to rename the username.

You can't read the password back from the system. If a coach loses it, you set a new one and share it.

#### Subscriptions

A subscription is a school's right to see a set of materials for a year. Form is at the top of the **Subscriptions** section.

1. Pick **Year** and a **Bundle** (or pick "— (custom only)" if you'll manage materials by hand).
2. Optionally add **Notes** (e.g. PO number, contract expiration date).
3. Click **Add subscription**.

Each school can have one subscription per year. Trying to add a duplicate gets a friendly error.

To remove a subscription, click **Remove** on its row, then **Confirm**.

#### Members

The people associated with this school: coaches, students, and any admins who happen to be tied to the school.

To add a member:

1. The person needs to have signed up first — they create an auth account through Supabase Studio, or in the future via a signup page.
2. In the **Members** panel, type their email, pick a role from the dropdown, click **Assign**. The system finds them by email and attaches them to this school with that role.

To change someone's role, pick a new value from the role dropdown on their row. To remove them from the school, click **Unassign**.

#### Deleting a school

The top-right **Delete school** button. Two clicks (one arms, one confirms). Members aren't deleted, just orphaned — you can reassign them to another school.

### Bundles

A bundle is a named collection of resource types. Schools subscribe to a bundle for a year; the bundle determines what coaches see.

#### Creating a bundle

1. On the **Bundles** page, fill in **Name** and optionally **Description**.
2. Check the resource types the bundle includes (Resource Guide, Practice Test, Flashcards, Power Guide, Cram Kit, etc.).
3. Click **Create bundle**.

The bundle is now selectable from a school's Subscriptions form.

#### Editing a bundle

Click the bundle name. Change name/description, check/uncheck resource types, click **Save**.

Changing a bundle changes what every subscribing school can see. Be careful — removing a resource type from a popular bundle will hide those materials from many coaches.

### Years

Academic years. Each material is tagged with a year; each subscription is for a specific year.

#### Adding a year

Type the year (e.g., 2027), click **Add**.

#### Activating / deactivating

The **Active** toggle controls what coaches and students see on dashboards by default. You can have multiple active years (useful during the transition from one year to the next).

### Mail lists

Track who's opted in to email outreach. Sending the email happens elsewhere — this is just the source of truth for membership.

The list called **Free sample leads** automatically collects emails from people who download a free sample.

#### Adding a list

Type a name and optional description, click **Create list**.

#### Managing members

Click a list, then on the detail page:
- **Add by email** to add someone. Optionally tag them with a school.
- **Unsubscribe** / **Resubscribe** to toggle without deleting them.
- **Remove** (two clicks) to hard-delete.

### History

Read-only audit views: the latest 50 file downloads and the latest 50 orders, with timestamps, who did what, and amounts.

---

## For coaches

You see four things in the nav.

### Dashboard

The school you're attached to and the subscriptions on file for it. If you see "No school assigned," contact DemiDec staff.

### Materials

The list of materials your school's subscription covers. You won't see materials that are hidden or that fall outside your bundle.

For each material there's a **Visible to students** checkbox. Toggling it on lets every student at your school see and download the material. Toggling it off hides it again.

You can also filter the list by year / subject / type.

Click a material's title to see its detail page with the file list. Click **Download** on a file to download it.

### Student login

The shared username and password that every student at your school uses to sign in.

#### First-time setup

1. Type a **Username** (the school's slug is pre-filled — change it to something memorable for students). Lowercase letters, numbers, dashes only.
2. Type a **Password** (at least 8 characters).
3. Click **Create student login**.

Share the username and password with your students however you usually communicate — printed list, message, etc.

#### Rotating the password

If you suspect the password has leaked, or just on a normal schedule:

1. Open the **Student login** page.
2. Leave the username unchanged (or change it if you'd like).
3. Type a **New password**.
4. Click **Update student login**.

Anyone currently signed in as a student is signed out. Tell students before you rotate so they aren't surprised.

You can't look the existing password up — just set a new one and share it.

### Sign out

Top-right of the screen.

---

## For students

Students see two pages: **Dashboard** and **Materials**.

They sign in with the username and password their coach gave them. After signing in, they go to **Materials**, see what their coach has enabled, click a title to open it, and click **Download** on individual files.

If a coach has not enabled any materials yet, the list is empty with the message *"Your coach hasn't enabled any materials yet."*

---

## Public pages (no account required)

These pages are visible to anyone, even without signing in.

### `/signup` — Order request

The order form mirrors the DemiDec catalog. Visitors:

1. Pick materials (with quantity and online/cardstock options).
2. Fill in their school, coach, address, and payment preference.
3. Click **Submit** and download the invoice PDF.
4. Email the invoice to contact@demidec.com along with their PO (or call in payment).

Nothing is charged on the site. The submission is saved as an `order_requests` row in the database; an admin tooling page for that isn't built yet, so day-to-day you'll know about new orders from the inbox at contact@demidec.com.

### `/free-sample` — Free sample download

Visitors pick a sample, enter their email, and get an instant download link. Their email is added to the **Free sample leads** mail list.

You control which materials are available by checking **Free sample** on the material's admin edit page (see [Free samples](#free-samples)).

---

If you get stuck on something that isn't in here, email contact@demidec.com.
