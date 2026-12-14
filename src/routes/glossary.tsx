import { createFileRoute } from "@tanstack/react-router";
import { canonicalHref, ogUrlFor } from "../lib/seo";

import Glossary from "../pages/Glossary";

const title = "Glossary — Quezon City FY2027 Budget";
const description = "Plain-language definitions of the FY2027 budget terms this portal uses — NEP, insertion candidate, Tier B offices — in the Budget API's own words, searchable.";

export const Route = createFileRoute("/glossary")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: ogUrlFor("/glossary") },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: canonicalHref("/glossary") }],
  }),
  component: Glossary,
});
