/**
 * One-time geocoder for imported spots.
 *
 * Uses OpenStreetMap Nominatim, one request per second, with a descriptive
 * User-Agent as their usage policy requires. It only fills spots whose
 * location is still NULL; rerunning is safe.
 *
 * Usage:
 *   DATABASE_URL="postgresql://..." pnpm geocode
 *
 * Use the Supabase "Connection string" (session pooler) here. The script needs
 * a direct Postgres connection because PostgREST cannot write a geography.
 */
import { Client } from "pg";

const KERALA = { minLat: 8.1, maxLat: 12.95, minLng: 74.7, maxLng: 77.6 };
const USER_AGENT = "KeralaFreeFoodFinder/0.1 (setup script; contact: owner@example.com)";

type DbSpot = { id: string; slug: string; name_en: string | null; name_ml: string; town: string | null };

type NominatimResult = {
  lat: string;
  lon: string;
  display_name: string;
  type: string;
  class: string;
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function search(query: string): Promise<NominatimResult[]> {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("q", query);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", "5");
  url.searchParams.set("countrycodes", "in");
  const response = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
  });
  if (!response.ok) throw new Error(`Nominatim ${response.status}`);
  return (await response.json()) as NominatimResult[];
}

function inKerala(result: NominatimResult): boolean {
  const lat = Number(result.lat);
  const lng = Number(result.lon);
  return (
    lat >= KERALA.minLat &&
    lat <= KERALA.maxLat &&
    lng >= KERALA.minLng &&
    lng <= KERALA.maxLng
  );
}

function looksLikeTownCentre(result: NominatimResult): boolean {
  return ["administrative", "village", "town", "city", "hamlet", "suburb"].includes(result.type);
}

async function main(): Promise<void> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error(
      "Missing DATABASE_URL. Copy the Supabase connection string into it:\n" +
        '  DATABASE_URL="postgresql://postgres.xxx:...@...:5432/postgres" pnpm geocode',
    );
    process.exit(1);
  }

  const isLocal = /localhost|127\.0\.0\.1/.test(connectionString);
  const client = new Client({
    connectionString,
    ssl: isLocal ? undefined : { rejectUnauthorized: false },
  });
  await client.connect();

  const { rows: spots } = await client.query<DbSpot>(
    `select id, slug, name_en, name_ml, town
     from spots
     where location is null and is_active
     order by name_ml`,
  );

  console.log(`Spots without a pin: ${spots.length}`);
  let geocoded = 0;
  let townCentroid = 0;
  let missed = 0;

  for (const spot of spots) {
    const name = spot.name_en ?? spot.name_ml;
    const town = spot.town ?? "Kannur";
    const query = `${name}, ${town}, Kannur, Kerala, India`;

    let choice: NominatimResult | undefined;
    let source: "geocoded" | "town_centroid" = "geocoded";

    try {
      const results = (await search(query)).filter(inKerala);
      await sleep(1100);
      choice = results[0];
      if (!choice) {
        const townResults = (
          await search(`${town}, Kannur, Kerala, India`)
        ).filter(inKerala);
        await sleep(1100);
        choice = townResults[0];
        source = "town_centroid";
      } else if (looksLikeTownCentre(choice)) {
        source = "town_centroid";
      }
    } catch (error) {
      console.error(`  ! ${name}: ${error instanceof Error ? error.message : String(error)}`);
      missed += 1;
      continue;
    }

    if (!choice) {
      console.log(`  - no result: ${name} (${town})`);
      missed += 1;
      continue;
    }

    const lat = Number(choice.lat);
    const lng = Number(choice.lon);
    await client.query(
      `update spots
       set location = ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
           location_source = $3
       where id = $4`,
      [lng, lat, source, spot.id],
    );
    if (source === "geocoded") geocoded += 1;
    else townCentroid += 1;
    console.log(`  ✓ ${name} → ${lat.toFixed(5)}, ${lng.toFixed(5)} (${source})`);
  }

  await client.end();
  console.log("");
  console.log(`Geocoded: ${geocoded}`);
  console.log(`Town centre fallback: ${townCentroid}`);
  console.log(`Not found: ${missed}`);
  console.log("Fix any wrong pins in Admin → Places → Place pin.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
