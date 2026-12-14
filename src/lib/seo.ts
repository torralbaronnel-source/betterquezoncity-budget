/**
 * SEO constants/helpers for route heads. The canonical origin is this
 * portal's own host — budget.betterquezoncity.org (the same host the root
 * og:image uses). Do NOT reuse portalConfig.siteUrl for canonicals/og:url:
 * that is the main portal apex (betterquezoncity.org), kept for printed
 * letter URLs that redirect here. Canonicalizing budget pages to the apex
 * would consolidate this portal's pages into the main portal's.
 */
export const PORTAL_ORIGIN = "https://budget.betterquezoncity.org";

/** Absolute canonical/og:url for a portal path ("/about", "/projects/dpwh/x"). */
export function canonicalHref(path: string): string {
  return `${PORTAL_ORIGIN}${path.startsWith("/") ? path : `/${path}`}`;
}

export function ogUrlFor(path: string): string {
  return canonicalHref(path);
}

/** Word-boundary trim so titles/descriptions fit SERP display lengths. */
export function capSeoText(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max * 0.5 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}
