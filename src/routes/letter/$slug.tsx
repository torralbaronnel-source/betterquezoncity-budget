import { createFileRoute } from "@tanstack/react-router";

import LetterDetail from "../../pages/LetterDetail";
import { canonicalHref, ogUrlFor } from "../../lib/seo";

/** /letter/<slug> slugs are district ids (leg:quezon-city:1st → quezon-city-1st). */
function districtLabel(slug: string): string {
  const ordinal = slug.split("-").find((t) => /^\d+(st|nd|rd|th)$/.test(t));
  if (ordinal) return `${ordinal} District`;
  return slug
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export const Route = createFileRoute("/letter/$slug")({
  head: ({ params }) => {
    const path = `/letter/${params.slug}`;
    const label = districtLabel(params.slug);
    const title = `Letter to Your ${label} Representative — Quezon City FY2027 Budget`;
    const description = `Ready-to-send letter to your ${label} House member asking for an explanation, documents, and accountability on the FY2027 DPWH projects for your district, with project annexes.`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:url", content: ogUrlFor(path) },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        { name: "twitter:card", content: "summary" },
      ],
      links: [{ rel: "canonical", href: canonicalHref(path) }],
    };
  },
  component: LetterDetail,
});
