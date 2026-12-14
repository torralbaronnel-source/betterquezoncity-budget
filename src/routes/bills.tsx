import { createFileRoute } from "@tanstack/react-router";
import { canonicalHref, ogUrlFor } from "../lib/seo";

import BillsPage from "../pages/BillsPage";

const title = "Bills by Quezon City Representatives — BatasWatch";
const description = "Twentieth-Congress bills by Quezon City's representatives and bills naming Quezon City, from the BatasWatch public API: keyword search, per-representative lists, and topic search with summaries.";

export const Route = createFileRoute("/bills")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: ogUrlFor("/bills") },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: canonicalHref("/bills") }],
  }),
  component: BillsPage,
});
