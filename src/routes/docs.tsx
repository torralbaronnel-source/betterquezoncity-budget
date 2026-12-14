import { createFileRoute } from "@tanstack/react-router";
import { canonicalHref, ogUrlFor } from "../lib/seo";

import DocsPage from "../pages/Docs";
import { datasetsQueryOptions, openApiQueryOptions } from "../lib/queries";

const title = "Budget API Docs — Quezon City";
const description = "The BetterGov.ph Budget API catalogue behind this portal: datasets, documents and every endpoint from the live OpenAPI spec, with JSON links.";

export const Route = createFileRoute("/docs")({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(datasetsQueryOptions()),
      context.queryClient.ensureQueryData(openApiQueryOptions()),
    ]),
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: ogUrlFor("/docs") },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: canonicalHref("/docs") }],
  }),
  component: DocsPage,
});
