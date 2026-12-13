# Decisions

Only choices that are not obvious from the code live here. Setup steps stay in
the project conversation.

## Scope

- **Temples, kavus and ambalams only.** The old `spot_type` enum has been removed
  from the schema, not hidden. The product does not list other faiths or
  restaurants.
- **Kannur first.** Public data stays in Kannur until real entries exist
  elsewhere. The bundled fallback contains all 68 Kannur places from
  `references/text.md`.
- **No login to browse.** Google login is only needed to add a place or suggest a
  correction.
- **Malayalam is the default.** English is one tap away. Switching language keeps
  the same page and must not move the layout.

## The list

- The card follows the Airbnb listing pattern: a square photo, a status pill, the
  place name, the town, and a grey line with the meal and estimated travel time.
  Distance sits on the right where a rating would sit. Everything else is on the
  detail page.
- Hover only zooms the photo slightly. The name never changes weight and no arrow
  appears, so nothing moves or reflows (the card keeps exactly the same box).
  Phones have no hover state, so the card stays still.
- The name is one line with an ellipsis, so every card is the same height. Distance
  sits on that same line, in the position Airbnb uses for a rating.
- The home list shows six places in two columns, with the map beside it. "See all
  68 places" opens the separate `/places` page instead of loading more rows into
  the home page.
- The home section is full-bleed, unlike the centred hero. Desktop uses a 60/40
  split: list left, a sticky map panel about one screen tall on the right, like
  Airbnb. Phones get a List/Map switch, one pane at a time. Clicking a pin filters
  the list to that place; "Show all" clears it.
- "Near me" centres the map on the visitor at zoom 12, not on the whole district.
  Without a location the map fits the district but never zooms out past zoom 11.
- "Near me" and search both scroll to the same results section, so the response is
  visible immediately.

## Look and type

- Palette: paper `#fbf7ef`, surface `#fffdf8`, ink `#221f1a`, muted `#6a6258`,
  line `#e8decd`, cream `#f5ebdd`, brand green `#3d5a46`, deep green `#2f4a38`,
  pale sage `#e1eee2`/`#dce8dd`. No orange, terracotta, marigold or red-orange UI
  tints. No pure black or pure white.
- The primary button is ink. Green is the brand and community colour, not the CTA.
- English type is **Inter**, including headings. Malayalam uses Noto Serif/Sans
  Malayalam. Earlier Optima/Belleza ideas were dropped because Optima is paid and
  Belleza is not a dependable system font.
- The hero title is written with explicit line breaks: three lines in both
  languages. The heading and subtitle have reserved heights, so switching
  language does not move the search box or the list below it.
- The header is not sticky and contains only the logo and language switch. The
  hero uses the temple-at-dawn photograph; the map lives on the detail page and in
  the split view.
- Motion is limited to the hero entrance, slow mist/motes, the card photo zoom
  and press scale. Reduced motion is respected.

## Data and pins

- Supabase is the source of truth when credentials exist. Without them,
  `lib/fallback.ts` reads the generated `lib/kannur-data.ts` so the list, status,
  distance, calendar and detail pages still work.
- Fallback pins are mostly town centroids, not temple gates. The detail page says
  the pin is approximate, and Directions searches by name instead of routing to a
  false pin.
- A card photo is a real uploaded photo when one exists. Otherwise it uses one of
  three bundled temple/food images. These are placeholders, not photos of that
  temple. Google Maps links give coordinates only; extracting Google's place
  photos is not part of the product (terms and no stable public endpoint).
- The map is Leaflet with OpenStreetMap tiles. Airbnb uses Google Maps, but that
  needs a billed Google Maps API key. "Directions" still opens Google Maps.
- A Google Maps share link is stored as text and its coordinates are extracted in
  the browser (`lib/maps.ts`). This is not Google API usage: the coordinates become
  our own data and are drawn on OpenStreetMap.
- Travel time is a stated estimate, not Google's traffic model: roughly 22 km/h
  under 5 km, 32 km/h under 15 km, 42 km/h above that. It is labelled "min" and is
  never presented as a promise.
- Imported spots start with no pin until the CSV or admin supplies one. The seed
  script writes pins through the service-role-only `seed_spot_location` function.

## Calendar

- `pnpm calendar` generates Malayalam calendar rows with Swiss Ephemeris
  (`sweph`), Lahiri ayanamsa and a Kochi sunrise day boundary. Swiss Ephemeris is
  the astronomy library; the product feature is the Malayalam/Kerala calendar.
- Day 1 is the civil date of the solar ingress (Sankramam). Nakshatra and tithi
  are computed at that sunrise and are approximate. Check against a printed
  Kerala calendar before launch.
- Tithi/paksha were removed as **schedule rule kinds** because Malayalam speakers
  do not use "Shashti" as a normal scheduling word and the owner did not want it
  in the contribution form. The calendar table still stores tithi for calendar
  display.
- The calendar page shows a month grid, the Malayalam date and nakshatra of each
  day, and how many places serve food. Clicking a day lists those places.
- Theyyam is a separate, optional layer. It is not the same as the Malayalam
  calendar and is not built yet.

## Security and review

- RLS is on for every table. Public reads use security-definer RPCs; writes check
  `is_admin()` again inside the database.
- The `anon` key is public. The `service_role` key bypasses RLS and is server-only;
  it must never have a `NEXT_PUBLIC_` prefix or be committed.
- Submissions are rate-limited to 10 per signed-in user per IST day by a trigger.
- Approving a submission marks it verified and public immediately. Hiding a place
  (`is_active = false`) removes it without deleting history.
- Non-admins see a "not authorised" page, not a 404. The admin review screen uses
  the real form, not a raw JSON editor. Rejection needs no reason.
- A Google Maps link can be pasted in submit and admin; the pin moves when
  coordinates are found.

## SEO

- Every page has a self-canonical and `ml`/`en`/`x-default` alternates.
- `sitemap.xml` lists home, calendar, all places, populated district pages and
  every spot in both languages. `robots.txt` blocks admin, submit, login, auth and
  API routes.
- Home emits `WebSite` JSON-LD; spot pages emit `Place` JSON-LD with geo and
  address. `llms.txt` gives assistants a plain-text index.
- The 404 page is branded and offers the map and calendar. `CONTENT_PLAN.md` holds
  the editorial plan.

## Tests

- `pnpm test` is Vitest: validation, schedule wording, calendar dates and
  translation-key parity.
- `pnpm test:e2e` is Playwright: home, language switch, spot page and a mocked
  location returning nearby results. It runs against the fallback.
- `pnpm test:db` is an optional PostGIS Docker test for nearby queries and RLS.

## Known gaps

- No Supabase project yet, so the app runs on the bundled 68-place dataset.
- Exact temple pins and real photos still need owner/contributor input.
- Theyyam events, a live "serving today" override and an admin pin-review queue
  are not built.
- A short YouTube how-to is planned before launch.
