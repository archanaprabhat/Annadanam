/// <reference lib="webworker" />
import { defaultCache } from "@serwist/next/worker";
import {
  CacheFirst,
  CacheableResponsePlugin,
  ExpirationPlugin,
  NetworkFirst,
  Serwist,
  type PrecacheEntry,
  type RuntimeCaching,
} from "serwist";

declare let self: ServiceWorkerGlobalScope & {
  __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
};

const nearbyCache: RuntimeCaching = {
  matcher: ({ url }) => url.pathname === "/api/nearby",
  handler: new NetworkFirst({
    cacheName: "nearby-api",
    networkTimeoutSeconds: 5,
    plugins: [
      new ExpirationPlugin({ maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 }),
      new CacheableResponsePlugin({ statuses: [200] }),
    ],
  }),
};

const mapTileCache: RuntimeCaching = {
  matcher: ({ url }) =>
    url.hostname === "tile.openstreetmap.org" || url.hostname.endsWith(".tile.openstreetmap.org"),
  handler: new CacheFirst({
    cacheName: "map-tiles",
    plugins: [
      new ExpirationPlugin({ maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 30 }),
      new CacheableResponsePlugin({ statuses: [0, 200] }),
    ],
  }),
};

const spotPageCache: RuntimeCaching = {
  matcher: ({ url, request }) =>
    request.mode === "navigate" && /\/spot\//.test(url.pathname),
  handler: new NetworkFirst({
    cacheName: "spot-pages",
    networkTimeoutSeconds: 5,
    plugins: [
      new ExpirationPlugin({ maxEntries: 50, maxAgeSeconds: 60 * 60 * 24 * 7 }),
      new CacheableResponsePlugin({ statuses: [200] }),
    ],
  }),
};

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [spotPageCache, nearbyCache, mapTileCache, ...defaultCache],
  // If a page the phone has never opened is requested offline, show the
  // Malayalam offline page rather than the browser's error page.
  fallbacks: {
    entries: [
      {
        url: "/ml/offline",
        matcher: ({ request }) => request.destination === "document",
      },
    ],
  },
});

serwist.addEventListeners();
