# Annadanam

A community map of **temples in Kerala serving free annadanam**. It is built for
ordinary visitors — older people, students, anyone who needs a meal — so the
interface is deliberately plain, Malayalam-first and list-first, with a real map
and one clear action: directions.

The app runs in Malayalam by default with a one-tap English toggle. It shows
nearby free-food spots sorted by distance and status, a map, special meals this
week, district pages, submissions with owner approval, and it installs as a PWA.
Everything is free-tier friendly: Next.js on Vercel + Postgres/PostGIS, Google
login and photo storage on Supabase.

- **App:** Next.js 15 App Router, TypeScript strict, Tailwind CSS
- **Data:** Supabase (Postgres 15 + PostGIS), row level security
- **Map:** Leaflet + OpenStreetMap
- **Languages:** `ml` (default) and `en` via next-intl
- **Look:** warm ivory, leaf green and ink; Instrument Serif + Inter, with Noto Serif/Sans Malayalam
- **PWA:** Serwist
- **Tests:** Vitest, Playwright, and a Docker Postgres test runner

Read `DECISIONS.md` for the choices made and the known gaps. The most important
one: the original WhatsApp list of ~68 Kannur temples was not supplied, so only
the entries quoted in the spec are in the seed CSV.

---

## 1. What you need

- Node.js 20 or newer and [pnpm](https://pnpm.io) 11 (`npm install -g pnpm`)
- Docker Desktop only if you want to run `pnpm test:db`
- A free [Supabase](https://supabase.com) account
- A Google account (for the owner login)
- A free [Vercel](https://vercel.com) account when you deploy

The commands below assume you are in the project folder:

```bash
cd "Default Project"
```

## 2. Run the app without a database

This is enough to use the V0 app. Without Supabase credentials, the app uses a
bundled Kannur dataset (12 temples, town-centroid pins) so **Find food near me**,
distance sorting and temple detail pages work immediately. The cards say
“Location approximate”. Connect Supabase for the real database and exact pins.

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Open <http://localhost:3000> — it redirects to `/ml`. The English version is
`/en`.

Stop the server with `Ctrl+C`.

## 3. Create the Supabase project and database

1. Go to <https://supabase.com/dashboard> → **New project**. Choose a name, a
   strong database password (save it), and the region closest to Kerala
   (`Southeast Asia (Singapore)` is a good default).
2. Wait until the project says **Active**.
3. In the left sidebar open **Database → Extensions**, search for **postgis**,
   and enable it. (Migration 0001 also runs `create extension if not exists
   postgis;`, so this is a belt-and-braces step.)
4. Open **SQL Editor → New query**. Apply the migrations **in order**. For each
   file, open it in a text editor, copy the whole file, paste it into the SQL
   editor and press **Run**:
   - `supabase/migrations/0001_extensions_types.sql`
   - `supabase/migrations/0002_tables.sql`
   - `supabase/migrations/0003_rls.sql`
   - `supabase/migrations/0004_storage.sql`
   - `supabase/migrations/0005_functions.sql`
   - `supabase/migrations/0006_nearby.sql`
   - `supabase/migrations/0007_public_reads.sql`
   - `supabase/migrations/0008_admin_writes.sql`

   If you use the Supabase CLI instead, run `supabase init` once (it creates
   `supabase/config.toml`), then `supabase link` and `supabase db push` to apply
   all migrations.

5. Check **Table Editor**: you should see `spots`, `schedules`, `events`,
   `calendar_days`, `submissions` and `admins`. Check **Storage**: the
   `spot-photos` bucket exists (created by migration 0004, 5 MB limit).

> The migrations are written to be safe to re-run, but if a later one fails,
> read the error before re-running earlier files. Never edit a migration that has
> already been applied; add a new numbered file instead.

## 4. Turn on Google login

1. Go to <https://console.cloud.google.com> → create a project (for example
   `annadanam`).
2. **APIs & Services → OAuth consent screen**: choose **External**, fill the app
   name and your email, and add yourself as a test user while the app is in
   testing mode.
3. **APIs & Services → Credentials → Create credentials → OAuth client ID**.
   Application type: **Web application**.
4. Under **Authorized JavaScript origins** add:
   - `http://localhost:3000`
   - `https://YOUR-VERCEL-DOMAIN` (later)
5. Under **Authorized redirect URIs** add the Supabase callback exactly:
   - `https://YOUR-PROJECT-REF.supabase.co/auth/v1/callback`
     (find the project ref in the Supabase URL)
6. Copy the **Client ID** and **Client secret**.
7. In Supabase: **Authentication → Providers → Google**, enable it, paste the
   client ID and secret, and save.
8. In Supabase: **Authentication → URL Configuration**:
   - **Site URL:** `http://localhost:3000`
   - **Redirect URLs:** add `http://localhost:3000/**` and, after deploying,
     `https://YOUR-VERCEL-DOMAIN/**`

## 5. Fill in the environment variables

Open `.env.local` and fill:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...          # Supabase → Project Settings → API → anon public
SUPABASE_SERVICE_ROLE_KEY=eyJ...              # Project Settings → API → service_role (SECRET)
NEXT_PUBLIC_SITE_URL=http://localhost:3000
# Optional, until the group exists:
NEXT_PUBLIC_WHATSAPP_GROUP_URL=
```

- The `anon` key is public and safe in the browser.
- The `service_role` key bypasses row level security. It is used only by the
  seed/calendar scripts and must **never** be given a `NEXT_PUBLIC_` prefix or
  committed to git.
- `DATABASE_URL` is only needed for geocoding (step 7). It is optional.

Restart `pnpm dev` after changing `.env.local`.

## 6. Generate the calendar and load the seed data

```bash
pnpm calendar
pnpm seed
```

`pnpm calendar` writes `supabase/seed/calendar/calendar_days.csv` and `.sql`
(2026-12-01 to 2027-12-31). `pnpm seed` reads the CSV, the Kannur rule CSV and
the event CSV, and prints a report:

```
Seed report
-----------
Calendar rows upserted: 396 (skipped 0)
Spots upserted:         12
Rules written:          ...
Events inserted:        ...
Rows needing review:    ...
```

It is safe to run twice: spots upsert on their slug, calendar rows upsert on the
date, rules are replaced, and identical events are not duplicated.

**About the missing list.** `data/seed/kannur.csv` currently contains only the
entries quoted in the build spec, because `data/raw/kannur.txt` was not
provided. To import the full Kannur list:

1. Paste the WhatsApp text into `data/raw/kannur.txt`.
2. Turn it into rows in `data/seed/kannur.csv` using the exact column order at
   the top of that file. Put `true` in `needs_review` whenever a timing or name
   is doubtful; never guess.
3. Run `pnpm seed` again. The report lists every `needs_review` row.

## 7. Place the imported spots on the map (optional but recommended)

Imported spots start with no pin. They still appear on district pages, but not
in "nearby" until they have coordinates. To geocode them with OpenStreetMap:

1. In Supabase: **Project Settings → Database → Connection string → URI**.
   Copy the **session pooler** URI and replace `[YOUR-PASSWORD]` with the
   database password you saved in step 3.
2. Run:

```bash
DATABASE_URL="postgresql://postgres.YOUR-REF:PASSWORD@aws-0-REGION.pooler.supabase.com:5432/postgres" pnpm geocode
```

The script waits 1.1 seconds between Nominatim requests, accepts results only
inside Kerala, and falls back to the town centre with
`location_source = 'town_centroid'` when the temple itself is not found. Fix any
wrong pins later in **Admin → Temples → Place pin**.

## 8. Make yourself the admin

1. Start the app and open <http://localhost:3000/ml>. Click **Sign in**, then
   **Continue with Google** and finish the Google screen.
2. In Supabase: **Authentication → Users**. Find your row and copy the **User
   UID** (a long UUID).
3. In **SQL Editor**, run this with your id:

```sql
insert into admins (user_id)
values ('PASTE-YOUR-USER-UID-HERE')
on conflict do nothing;
```

4. Open <http://localhost:3000/ml/admin>. You should see the review queue.
   Anyone who is not in `admins` gets a normal 404.

To remove admin access later: `delete from admins where user_id = '...';`.

## 9. Set the WhatsApp group link (optional)

The community band says "Group link coming soon" until you create the group.

1. Create the group in WhatsApp.
2. Copy the invite link (it starts with `https://chat.whatsapp.com/`).
3. Add it to `.env.local` and Vercel:

```dotenv
NEXT_PUBLIC_WHATSAPP_GROUP_URL=https://chat.whatsapp.com/...
```

4. Restart the dev server. The band and footer now show a working **Join the
   WhatsApp group** button.

## 10. Using the admin dashboard

- **Review queue (`/admin`)** — pending submissions, oldest first. Click one.
- **Review page** — shows the submitted data as JSON, the current spot (for
  edits) and the uploaded photo. You can fix the JSON, then **Save changes**;
  **Approve and close** saves and approves. **Reject** requires a reason.
- **Temples (`/admin/spots`)** — search by name, filter by district, verification
  and whether a pin exists. Click a place to edit it.
- **Edit place (`/admin/spots/[id]`)** — all text fields, verification
  ("Community list" / "Verified"), visibility, recurring rules, events, and the
  **Place pin** map. Press **Save** for the fields/rules/events; the pin has its
  own **Save pin** button.
- Approving an edit or new place marks it verified and makes it public
  immediately. Hiding a place (`is_active = false`) removes it from public pages
  without deleting it.

The database re-checks `is_admin()` inside `approve_submission`,
`reject_submission` and the location writer, so a forged request still fails.

## 11. Run the checks

```bash
pnpm typecheck     # TypeScript strict
pnpm test          # Vitest: validation, wording, calendar, translation keys
pnpm test:db       # Docker: migrations, 10 nearby tests, RLS security checks
pnpm test:e2e      # Playwright smoke test (needs browsers)
```

First time for Playwright:

```bash
pnpm exec playwright install chromium
```

`pnpm test:e2e` starts `pnpm dev` itself. Without Supabase credentials the spot
list is empty, so the smoke test falls back to the Kannur district page and
records an annotation. Run it against a seeded deployment (or with your
`.env.local` filled) to exercise a real spot page.

## 12. Deploy to Vercel

1. Put the project in a GitHub repository. Do **not** commit `.env.local`.
2. In Vercel: **Add New → Project**, import the repository. The default build
   command (`pnpm build`) and output are correct.
3. Add the environment variables from step 5 (and the optional WhatsApp link). Set
   `NEXT_PUBLIC_SITE_URL` to your Vercel URL (for example
   `https://annadanam.vercel.app`).
4. Deploy.
5. Update the URL lists:
   - Supabase **Authentication → URL Configuration**: add the Vercel URL and
     `https://YOUR-VERCEL-DOMAIN/**`.
   - Google OAuth client: add the Vercel origin and keep the Supabase callback
     redirect URI.
6. Sign in on the deployed site and make yourself admin again if this is a new
   Supabase project (step 8).
7. Open the site on Android Chrome → menu → **Install app** to check the PWA.

The service worker is disabled in `pnpm dev`; test installability and offline
behaviour on a production build (`pnpm build && pnpm start`) or on Vercel.

## 13. Troubleshooting

| Symptom | Fix |
| --- | --- |
| Home page lists are empty | Fill `.env.local`, restart `pnpm dev`, then run `pnpm seed`. Check that `spots.is_active` is true. |
| `pnpm seed` says missing env | `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` must be in `.env.local`. |
| `/ml/admin` is a 404 | Your user id is not in `admins`. Run the insert from step 8, then reload. |
| Google login returns to the login page with an error | The Supabase callback URL, Supabase redirect allow-list, and Google redirect URI must match exactly. `http://localhost:3000/auth/callback` is the app callback; Supabase's own callback is `https://PROJECT.supabase.co/auth/v1/callback`. |
| Photo upload fails | The file must be JPEG/PNG/WebP and under 5 MB. Check Storage → `spot-photos` and that you are signed in. |
| A place has no map pin | Either geocode it (`pnpm geocode`) or use **Admin → Temples → Place pin**. District pages show it either way. |
| Map is blank or grey | OpenStreetMap tiles may be blocked by the network. The list still works; try another network. |
| Nearby results are empty | The spot needs a pin and a matching schedule within 7 days. Check the rules and the `calendar_days` table. |
| Calendar rows look wrong | Correct them in Supabase **Table Editor → calendar_days**. The generated values are approximate; see `DECISIONS.md`. |
| Type errors in `supabase/seed/seed.ts` after schema changes | Update `lib/supabase/database.types.ts` too; it is hand-written. |

## 14. Where things live

```
app/[locale]/                 pages: home, spot, district, submit, login, admin, offline
app/api/nearby/route.ts       wrapper around the nearby_spots SQL function
components/                   UI, map, forms, admin editor
lib/                          data access, validation, schedule wording, Supabase clients
lib/fallback.ts               local V0 Kannur dataset used before Supabase is configured
messages/ml.json, en.json     every UI string
supabase/migrations/          schema, RLS, functions (apply in numeric order)
supabase/seed/calendar/       generated Malayalam calendar + generator
supabase/seed/seed.ts         importer and report
public/img/                   optimized hero, banana leaf, lamp and footer plates
references/source-images/     large AI source plates (ignored)
data/seed/kannur.csv          one row per timing rule
data/seed/kannur-events.csv   festival/special-meal events
scripts/test-db.ts            disposable PostGIS tests + security checks
tests/unit, tests/e2e         Vitest and Playwright
DECISIONS.md                  choices, gaps, launch checklist
references/                   supplied design reference (not served)
```

## 15. Before launch

- Replace the placeholder contact email (`footer.contact` in both message
  files).
- Have a native Malayalam speaker review `messages/ml.json`.
- Check the generated calendar against a printed Kerala calendar.
- Add the full Kannur list and review every `needs_review` row.
- Replace the placeholder app name if you choose a different one.
- Confirm the Shashti rule reading on the first real entry that uses it.
