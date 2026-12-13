# Annadanam

A Malayalam-first map of Kerala temples, kavus and ambalams that serve free
annadanam. It is list-first so an older visitor or a student can find a meal
without an account. Malayalam is the default and English is one tap away.
Next.js 15 + TypeScript + Tailwind, Supabase/PostGIS, Leaflet/OpenStreetMap and a
Serwist PWA.

## Run

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Open <http://localhost:3000>; it redirects to `/ml`. English is `/en`. Without
Supabase keys the app uses the bundled Kannur dataset, so the list, distance,
calendar and detail pages still work.

For a real database, paste `supabase/setup.sql` into the Supabase SQL editor once,
then add the keys to `.env.local` and run `pnpm seed`.

## Checks

```bash
pnpm typecheck
pnpm test
pnpm build
pnpm test:e2e
pnpm test:db      # optional, needs Docker
```

First time only: `pnpm exec playwright install chromium`.

`pnpm calendar` regenerates the Malayalam calendar files; `pnpm seed` imports the
CSV into Supabase when credentials are configured. Product choices and known gaps
are in `DECISIONS.md`; the editorial plan is in `CONTENT_PLAN.md`.
