import { createFileRoute } from "@tanstack/react-router";
import { canonicalHref, ogUrlFor } from "../lib/seo";

import CitizenReportsPage from "../pages/CitizenReportsPage";

const title = "Citizen Reports — Budget Analyses";
const description = "Independent budget analyses by citizens, journalists and civic groups reading the same documents — department reviews, hearing digests and district maps, curated beside this Quezon City portal.";

export const Route = createFileRoute("/citizen-reports")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: ogUrlFor("/citizen-reports") },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: canonicalHref("/citizen-reports") }],
  }),
  component: CitizenReportsPage,
});
