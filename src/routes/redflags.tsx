import { createFileRoute } from "@tanstack/react-router";
import { canonicalHref, ogUrlFor } from "../lib/seo";

import RedFlagsPage from "../pages/RedFlagsPage";

const title = "Red Flags — Quezon City FY2027";
const description = "Quezon City lines to check first: unconfirmed matches, largest House-only candidates, scope-review lines and biggest increases — candidates, not findings.";

export const Route = createFileRoute("/redflags")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: ogUrlFor("/redflags") },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: canonicalHref("/redflags") }],
  }),
  component: RedFlagsPage,
});
