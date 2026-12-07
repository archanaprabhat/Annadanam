
## Local V0 fallback (before Supabase credentials)

`.env.local` has empty Supabase keys, so the app would otherwise be a static UI.
`lib/fallback.ts` now bundles the 12 known Kannur entries with town-centroid
coordinates and their recurring rules. `lib/data.ts` and `/api/nearby` use it only
when `createServerSupabase()` returns null; a configured Supabase project always
takes priority.

- Pins are town centroids, not temple pins. Cards show “Location approximate”
  and directions search by name.
- Daily, weekly, monthly-date and nth-weekday rules produce real open/later/
  upcoming status in IST. Nakshathra and Malayalam-date rules keep the spot but
  leave status to the real calendar/Supabase path.
- This is a demo bridge, not the source of truth. The importer, geocoder and admin
  pin placement remain the production path.


## Temple-only product pivot (2026-12-07)

The owner narrowed V0 from "all faiths" to **temples only**. The store still has
the old `spot_type` enum values so existing rows are not destroyed, but the
public UI, submission form and admin editor now create temples only. The copy,
brand (`Annadanam`), meta description and PWA manifest were rewritten around
temple annadanam. The original multi-faith "every faith welcome" lines no longer
apply.

### What this removed

- Spot-type and meal-type filters from the public results. Temple-only makes the
  type filter redundant, and the meal filter added cognitive load for the
  intended older/student audience. One "Open now" switch remains.
- The decorative hero map illustration. The hero now contains a real Leaflet
  map centred on the chosen district (Kannur by default), with real pins once
  data exists. Location results refit the map.
- The "How it works" contribution callout was replaced by a WhatsApp community
  band directly after the results list.
- The header's district link and larger navigation. The header now has the
  brand, the language text switch and one "Add a temple" pill, matching the
  supplied reference.

## Design reference and system

The owner supplied `references/ai-voice-agent-landing-page-v1.zip` (Cairn
Agents, MIT). The UI borrows its structure, not its code or copy:

- Instrument Serif for Latin display type; Noto Serif Malayalam for Malayalam
  display type; Inter + Noto Sans Malayalam for UI text.
- Warm ivory `#fbf7ef` page, `#fffdf8` surfaces, ink `#221f1a` text, leaf
  green `#3d5a46` for brand/actions, deep green `#2f4a38` for the community
  band, and cream `#f5ebdd` for quiet bands.
- The main CTA is ink (`#221f1a`) with paper text, so it is distinct from the
  green brand without introducing an orange/red tint. Green is the dominant
  identity colour again; the earlier terracotta/marigold direction was removed
  after owner review.
- 14 px cards, 10 px inputs, pill buttons, hairline borders, centred hero copy.
- The hero uses the supplied Kerala-temple-at-dawn plate, not a Leaflet map.
  A live map remains on temple detail pages. The header is not sticky and has
  only the logo and language switch.
- Footer with four columns and a huge masked wordmark.
- Motion is limited to a single hero entrance, slow mist/motes, 2 px card lift
  on hover, and press scale; reduced-motion is respected.
- Source plates live in `references/source-images/` (ignored by git);
  `pnpm images` writes the optimized AVIF/WebP files in `public/img`.

## WhatsApp group

`NEXT_PUBLIC_WHATSAPP_GROUP_URL` is optional. When set to an `https://` invite,
the community band after the results and the footer link become a working
"WhatsApp group" button. Until then both show "Group link coming soon" rather
than pointing at a dead URL. The repository does not contain a group link.


# Decisions

This file records every choice that the build spec did not settle, plus the
known gaps. It is meant to be read alongside `README.md`.

## Data: the Kannur list is missing

- **The raw list is not in the repository.** `data/raw/kannur.txt` was never
  provided, so the expected ~68 real entries could not be transcribed. I did
  **not** invent temples, timings or towns to reach a count. `data/seed/kannur.csv`
  contains only the entries that appear in the spec itself (the six pattern
  examples plus the named edge cases and festivals): 12 spots and 14 CSV rows.
- **What to do next.** Paste the WhatsApp text into `data/raw/kannur.txt`, turn
  it into `data/seed/kannur.csv` using the column list in the spec, mark doubtful
  rows `needs_review=true`, then run `pnpm seed`. The importer and report are
  ready for the full list.
- **Consequence for Milestone 3.** The "about 68 entries" check cannot pass with
  the supplied material. The importer is idempotent and reports `needs_review`
  rows, but the owner still has to supply the source text.
- **Consequence for Milestone 2.** The owner's ten reference dates could not be
  checked because no printed-calendar values were supplied. Three dates that the
  spec names (2026-12-16 Dhanu 1, 2027-07-17 Karkidakam 1, 2027-08-17 Chingam 1)
  are asserted in `tests/unit/calendar.test.ts`; the rest are approximate and
  need Archana's review.

## Calendar generation

- Swiss Ephemeris (`sweph`) with Lahiri ayanamsa and sidereal longitudes.
- The day boundary is sunrise at Kochi (9.9312 N, 76.2711 E).
- Malayalam month day 1 is the **civil date** of the sidereal solar ingress
  (Sankramam), not the exact ingress instant. This keeps the table simple and is
  what the spec's "Sankramam and the 1st are the same day in V0" allows.
- Nakshatra and tithi are computed for the same sunrise. Values are approximate;
  `calendar_days.csv`/`.sql` are generated artefacts checked into the repo.
- `is_mandalakalam` is set for the Mandalakalam window and `is_navaratri` for the
  Navaratri window. Both are date-range flags, not astronomical calculations.
- The seed script also uploads `calendar_days.csv`, so `pnpm seed` is enough
  after `pnpm calendar`. `pnpm calendar --upload` still works on its own.

## Database

- **Extra RPCs.** PostGIS `geography` is not exposed by PostgREST, so the app
  could not read pins or write them directly. Added:
  - `public_spots(p_district)` for the list/detail pages (active rows only).
  - `spot_statuses(uuid[], timestamptz)` so district pages can show status
    badges for spots that have no coordinates (which `nearby_spots` excludes).
  - `admin_spot_location(uuid)` and `admin_spot_rows(...)` for the admin screens.
  - `set_spot_location(uuid, lat, lng)` so the owner can place a pin.
  Each admin function repeats `is_admin()` even though it is `security definer`.
- **Migration 0008** adds the admin location writer and the admin list helper.
  It is a new file rather than editing 0007 so existing deployed databases can
  apply only the new migration.
- **Admin guard** calls `is_admin()` instead of selecting `admins`, because
  `admins` deliberately has no RLS policy. Non-admins get `notFound()` (404).
- **Submission rate limit** is a `before insert` trigger: 10 submissions per
  signed-in user per IST day. The UI also shows a friendly error, but the
  database is the source of truth.
- **Edit approval** reads `schedules` from the full payload, not from
  `changes`. The first draft overwrote the payload with `changes`, which silently
  dropped replacement rules on edit submissions; this is fixed in 0005.
- **Storage** bucket `spot-photos` is created by migration 0004 with a 5 MB
  limit and an image MIME allow-list, public read, authenticated insert, admin
  delete.

## Seed pipeline

- The spec defines one CSV with rule columns. Festival events do not fit those
  columns, so there is a second file, `data/seed/kannur-events.csv`. The importer
  reads both. This is an addition, but it is the simplest way to keep the
  festival ranges out of the rule columns.
- Spots upsert on a slug made from `name_en + town`, matching the SQL
  `slugify()`/`unique_spot_slug()` behaviour. `name_en_is_auto` is `true` for all
  imported rows.
- Re-running the seed replaces the recurring rules for the spots in the CSV so
  there are no duplicates. It only inserts an event when an identical
  `(spot, starts_at, ends_at, meal)` row is absent. Admin-created events on other
  spots are untouched.
- Geocoding is a separate `pnpm geocode` step using Nominatim, one request per
  second, a descriptive User-Agent, and a Kerala bounding-box check. It needs a
  direct `DATABASE_URL` because PostgREST cannot write geography. Town-centre
  fallbacks use `location_source = 'town_centroid'` and cards show "Location
  approximate"; the Directions link searches by name.
- Festival event times not given in the source use the spec's default lunch
  window and are marked `needs_review=true`. The imported past Payyannur event
  stays in the table but is never shown because its window has ended.
- `Meenkulam Sree Krishna` (no own timing), `Cherukunnu Kundile Valappil`
  ("last Friday of the Malayalam month", unsupported) and the Parassinikkadavu
  Dec 2–3 closure sentence are imported without guessed rules/closures, marked
  `needs_review=true`, with a note. The spec explicitly asks for this.
- Because the raw list is missing, the CSV's `source_note` values refer to the
  spec's item numbers only; they are not a full traceability trail.

## App and UX

- **Language.** `next-intl` middleware writes the `NEXT_LOCALE` cookie, so the
  last language choice is remembered. Malayalam is the default and every route
  has an explicit `/ml` or `/en` prefix.
- **Font.** Noto Sans Malayalam is loaded with `next/font/google` (self-hosted at
  build time, `display: swap`).
- **Map.** Leaflet + react-leaflet + OpenStreetMap tiles. The map component is
  loaded client-side only. Map tiles are cached by the service worker (cap 200)
  and `/api/nearby` and spot pages are network-first with a cache fallback.
- **Offline.** The home page keeps the last nearby result in `localStorage` and
  shows the "Offline, showing saved results" banner. Serwist also precaches an
  offline page (`/ml/offline`) for documents never visited. The offline page is
  Malayalam-only in the fallback; the in-app banner is translated.
- **No new event submission UI for visitors.** The schema and admin review
  support `new_event`, and the owner can add events in the admin spot editor.
  The visitor submit page covers new places and corrections only, matching
  section 8's fields. This avoids a half-built event form.
- **Admin "Edit then approve"** edits the submission payload as JSON, with the
  readable photo and current spot beside it. Reusing the full public submit form
  in the admin would mean a second auth/validation path. After approval the
  owner edits all fields, rules, events and the pin in `/admin/spots/[id]`, which
  reuses the same `MapPicker` and `ScheduleBuilder` components as the public
  form. This is the one place where the implementation is simpler than the
  wording in section 9.
- **Admin quick actions.** Mark verified / Hide are expressed as the
  `verification` select and visibility checkbox in the spot editor rather than
  separate row buttons. The effect is the same and keeps one write path.
- **Photo previews in the admin** load from the public bucket URL. The photo is
  uploaded before review, so it is already public; submissions themselves are
  not readable by the public.
- **Directions** use coordinates only for a real pin. Town-centroid pins search
  by name so nobody is sent to the middle of a town.
- **No image upload during admin edit.** V0 only uploads photos in the public
  submit form; the admin can see the submitted photo. Adding an admin upload
  control was not in the spec's field list.
- **Header language toggle** keeps the pathname (including the page) but not the
  query string. This is because `useSearchParams()` in a shared header would
  force a Suspense boundary on every page. The page and locale are what the spec
  asks to keep.

## Tests and environment

- `pnpm test:db` starts a disposable `postgis/postgis:15-3.4` Docker container,
  creates stub `auth`/`storage` schemas, applies all migrations, runs the ten
  fixed-date nearby tests and the RLS security checks. It needs Docker but no
  Supabase project.
- `pnpm test` runs Vitest unit tests for validation, schedule wording, the
  generated calendar and message-key parity.
- `pnpm test:e2e` runs one Playwright smoke test on a Pixel 5 viewport. It opens
  the home page, switches to English and opens a spot. With no Supabase
  credentials there are no spots, so the test falls back to the Kannur district
  page and records an annotation. Run it against a seeded deployment to exercise
  a real spot page.
- The production build runs without Supabase credentials; pages return empty
  lists instead of crashing. This is intentional so Vercel previews and CI can
  build before secrets exist.

## Launch items for Archana

- Replace the placeholder contact email in `messages/ml.json` and
  `messages/en.json` (`footer.contact`).
- The Malayalam UI was written by the agent. **It needs a native review by
  Archana** before launch, especially `hero`, `how`, `submit.schedule` and the
  admin labels.
- Confirm the Shashti rule reading (Shukla Paksha Shashti) on the first real
  entry that uses it.
- Check the generated calendar against a printed Kerala calendar and correct
  rows in the Supabase table editor; then re-run `pnpm seed` only if you want
  the CSV version back.
- Decide whether imported spots stay "Community list" or are marked verified
  from day one. The importer uses "Community list".
