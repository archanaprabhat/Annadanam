# Annadanam

A Malayalam-first map of Kerala temples, kavus and ambalams that serve free
annadanam. It is built for ordinary visitors — older people, students, anyone who
needs a meal — so it is list-first, has one clear action per screen, and needs no
login to browse. Malayalam is the default; English is one tap away. The app is
Next.js 15 + TypeScript + Tailwind, with Supabase/PostGIS for data,
Leaflet/OpenStreetMap for maps, and Serwist for the PWA.

## Run

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Open <http://localhost:3000>; it redirects to `/ml`. English is `/en`. Without
Supabase keys the app uses a small bundled Kannur sample so the list, distance
and detail pages still work.

## Checks

```bash
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm test:db      # optional, needs Docker
```

First time only: `pnpm exec playwright install chromium`.

See `DECISIONS.md` for product choices, data caveats and known gaps.
