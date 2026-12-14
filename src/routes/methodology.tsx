import { createFileRoute } from "@tanstack/react-router";
import { canonicalHref, ogUrlFor } from "../lib/seo";

import Methodology from "../pages/Methodology";

const title = "Methodology — Quezon City FY2027 Budget";
const description = "How the NEP and House Bill 10858 lines are paired for Quezon City: the source documents, the status groups, and the checks against published totals.";

export const Route = createFileRoute("/methodology")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: ogUrlFor("/methodology") },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: canonicalHref("/methodology") }],
  }),
  component: Methodology,
});
