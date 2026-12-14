import { createFileRoute } from "@tanstack/react-router";
import { canonicalHref, ogUrlFor } from "../lib/seo";

import DisclaimerPage from "../pages/DisclaimerPage";

const title = "Disclaimer — Quezon City Budget";
const description = "Independent-analysis notice for the Quezon City budget portal: the API's disclaimers in full, how to read candidate changes, and where the official documents govern.";

export const Route = createFileRoute("/disclaimer")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: ogUrlFor("/disclaimer") },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: canonicalHref("/disclaimer") }],
  }),
  component: DisclaimerPage,
});
