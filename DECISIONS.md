# Decisions

This file records the choices behind the current build. Check it before changing
the product. Setup steps are kept in the project conversation, not here.

## Product scope

- **Temples only.** V0 is for Kerala temples, kavus and ambalams that serve free
  annadanam. The database still has the old `spot_type` values so existing rows
  are not destroyed, but the public UI, submit form and admin editor only create
  temples. No type filter is shown, because every result is a temple.
- **Kannur first.** The public data set stays in Kannur until real entries exist
  for other districts.
- **No login to browse.** Google login is only for adding a place or suggesting a
  correction.
- **Malayalam first.** Malayalam is the default and English is one tap away. The
  switch keeps the same page and must not move the layout.

## The list card (quiet row)

The card answers three questions only: which place, is food available today, and
how far. It shows:

- a status dot and one short status line;
- the place name;
- town and district;
- distance, once location is shared;
- a whole-card link to the detail page.

The arrow is hidden until hover and sits beside the name, not at the card edge.
On hover the name turns leaf green and the arrow slides in. The card does not
repeat "temple", "community list", "location approximate", the full time range,
meal type or a second Directions button. Those live on the detail page.

Ten card variants were built on a temporary `/tryouts` page. The owner chose
"quiet row" (variant 01), the production card was replaced, and the tryout page
was deleted.

## Look and type

- Palette: paper `#fbf7ef`, surface `#fffdf8`, ink `#221f1a`, muted `#6a6258`,
  line `#e8decd`, cream `#f5ebdd`, brand green `#3d5a46`, deep green `#2f4a38`,
  pale sage `#e1eee2`/`#dce8dd`. No orange, terracotta, marigold or red-orange
  UI tints. No pure black or pure white.
- The primary button is ink, not green. Green is the brand and community colour.
- English type is Optima. Optima is a paid Linotype font and cannot be bundled,
  so the stack asks for Optima first (macOS/iOS have it) and falls back to the
  open Belleza face, which has the same flared, humanist feel. Malayalam uses
  Noto Serif/Sans Malayalam.
- The hero uses the temple-at-dawn photograph, not a map. The map stays on the
  detail page.
- The header is not sticky and has only the logo and language switch. The footer
  shows the paddy-field image behind the wordmark.
- Motion is limited to the hero entrance, slow mist/motes, a small card lift and
  press scale. Reduced motion is respected.

## Hero search and location

The hero has one search bar with two ways to start: type a temple or town, or
press "Near me". Both scroll to the same list. "Near me" asks for location; if it
is denied, the user can still search or show all of Kannur. This is the
"choose your town first, near me second" order, kept inside one control.

## Data and pins

- Supabase is the source of truth when credentials exist. `lib/fallback.ts` is a
  local sample of 12 known Kannur entries, used only when Supabase is not
  configured. It keeps search, distance, status and detail pages working during
  design work.
- Fallback pins are town centroids, not temple pins. The detail page says the pin
  is approximate and Directions searches by name. The production path is exact
  pins from the importer, `pnpm geocode`, or the admin "Place pin" tool.
- Google Maps pins cannot be copied wholesale. Google's data is proprietary and
  its APIs are paid and licensed. Exact pins are achieved by storing the
  coordinates once (from the temple's own address, a Google Maps share link, OSM,
  or a site visit) in our database. After that they are ours to show on
  OpenStreetMap.
- `spot_type` stays in the schema for compatibility. It is not shown publicly.

## Calendar

- `pnpm calendar` generates Malayalam calendar rows with Swiss Ephemeris
  (`sweph`), Lahiri ayanamsa and a Kochi sunrise day boundary. Swiss Ephemeris is
  the astronomy library; the calendar itself is the Malayalam/Kerala calendar.
- The generator writes `supabase/seed/calendar/calendar_days.csv` and `.sql`.
  These are committed build artefacts, which is why they appear in git.
- Day 1 is the civil date of the solar ingress (Sankramam). Nakshatra and tithi
  are computed at the same sunrise and are approximate. Check against a printed
  Kerala calendar before launch.
- Mandalakalam and Navaratri are date-range flags, not astronomical calculations.

## Seeding and geocoding

- `pnpm seed` reads `data/seed/kannur.csv` (recurring timings) and
  `data/seed/kannur-events.csv` (festival/special meals), plus the generated
  calendar CSV, and writes them to Supabase using the `service_role` key.
- It is idempotent: spots upsert on slug, calendar rows on date, rules are
  replaced for the seeded spots, and identical events are not duplicated.
- Imported spots start with no pin, so they appear on district pages but not in
  nearby results until they have coordinates.
- `pnpm geocode` uses Nominatim (OpenStreetMap) one request at a time, accepts
  only Kerala results, and falls back to the town centre with
  `location_source = 'town_centroid'`. Fix wrong pins in the admin.

## Security

- Row level security (RLS) is on for every table. The public can read active
  spots; writes go through functions that check `is_admin()`.
- The `anon` key is public and safe in the browser. The `service_role` key
  bypasses RLS and is used only by server scripts. It must never have a
  `NEXT_PUBLIC_` prefix or be committed.
- Submissions are rate-limited to 10 per signed-in user per IST day by a database
  trigger. The UI shows a friendly message, but the database is the source of
  truth.
- Approving an edit or new place marks it verified and public immediately.
  Hiding a place (`is_active = false`) removes it from public pages without
  deleting it.
- Non-admins get a 404 on `/admin`. The database re-checks `is_admin()` inside
  the write functions, so a forged request still fails.

## Tests

- `pnpm test` is Vitest: validation, schedule wording, calendar dates and
  translation-key parity.
- `pnpm test:e2e` is Playwright: it starts the dev server, loads the home page,
  switches language, opens a spot, and checks that location returns nearby
  results. It runs against the bundled fallback when Supabase is absent.
- `pnpm test:db` starts a disposable PostGIS Docker container, applies the
  migrations, and checks nearby queries and RLS. Docker is only needed for this
  optional database test.
- A smoke test is a short, broad check that the main path still works; it is not
  a full test of every feature.

## Known gaps / next

- No Supabase project or credentials yet, so the app runs on the fallback sample.
- The full ~68-entry Kannur list and exact temple pins are still missing.
- Exact pins can be added later in the admin; no data is lost by starting with
  town centroids.
- The "Temples near you" split view (list left, map right, click a pin to filter,
  reset button) is the next UI build.
- The Theyyam calendar from dtpckannur.com should be imported by a script into
  dated events, shown only while active and filtered by district/proximity, not
  scraped at request time.
- An admin "Serving today / Not serving today" override is recommended for
  festival days and cancellations.
- The SEO layer (unique metadata, canonicals, hreflang, sitemap, robots, JSON-LD,
  custom 404, `llms.txt`) and `CONTENT_PLAN.md` are still to do.
- A short YouTube how-to video is planned before launch.

## Superseded

Earlier decisions that no longer describe the site: the terracotta/marigold
palette, the hero Leaflet map, the sticky header with an "Add a temple" pill, the
spot-type and meal filters, and the `/tryouts` card page. They were replaced by
the green palette, the photo hero, the minimal header, one "Open now" control and
the quiet-row card.
