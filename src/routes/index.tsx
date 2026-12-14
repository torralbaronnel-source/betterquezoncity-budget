import { createFileRoute } from "@tanstack/react-router";

import Home from "../pages/Home";
import { canonicalHref, ogUrlFor } from "../lib/seo";

const title = "Quezon City FY 2027 Budget Projects";
const description = "Compare every Quezon City project in the FY 2027 NEP and House Bill 10858, with amounts, offices, districts, source pages and CSV downloads.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: ogUrlFor("/") },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:card", content: "summary" },
    ],
    // Self-canonical on this portal's own host (budget.betterquezoncity.org).
    // portalConfig.siteUrl is the main-portal apex and must not be used here:
    // it would consolidate the budget homepage into betterquezoncity.org.
    links: [{ rel: "canonical", href: canonicalHref("/") }],
  }),
  component: Home,
});
