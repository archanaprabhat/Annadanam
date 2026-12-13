import { notFound } from "next/navigation";

/**
 * Any unknown path under a locale reaches this page, so the branded
 * [locale]/not-found screen is used instead of Next's built-in 404.
 */
export default function CatchAllPage() {
  notFound();
}
