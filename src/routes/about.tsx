import { createFileRoute } from "@tanstack/react-router";
import { canonicalHref, ogUrlFor } from "../lib/seo";

import About from "../pages/About";

const title = "About the Quezon City Budget Data";
const description = "See the exact API queries, source documents, budget definitions, exclusions and public notices behind the Quezon City Budget Transparency Portal.";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: ogUrlFor("/about") },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: canonicalHref("/about") }],
  }),
  component: About,
});
