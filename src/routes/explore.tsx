import { createFileRoute } from "@tanstack/react-router";
import { canonicalHref, ogUrlFor } from "../lib/seo";

import ExplorePage from "../pages/ExplorePage";

const title = "Explore Quezon City FY2027 Budget";
const description = "Breakdowns of every Quezon City FY2027 line: by status, program, DPWH office, program line and PAP, plus unconfirmed matches and geolocated projects.";

export const Route = createFileRoute("/explore")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: ogUrlFor("/explore") },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: canonicalHref("/explore") }],
  }),
  component: ExplorePage,
});
