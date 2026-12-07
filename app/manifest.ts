import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Free Food Finder",
    short_name: "Free Food",
    description: "A community map of places in Kerala where anyone can get a free meal.",
    start_url: "/ml",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#FFFAF3",
    theme_color: "#B45309",
    lang: "ml",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
