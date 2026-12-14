import { createFileRoute } from "@tanstack/react-router";
import { canonicalHref, ogUrlFor } from "../lib/seo";

import ContractorsPage from "../pages/ContractorsPage";

const title = "Contractors — Quezon City Budget";
const description = "The Budget API carries no contractor field, so no ranking is invented here: where Quezon City's PhilGEPS awardee records and the national contractors view actually live.";

export const Route = createFileRoute("/contractors")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: ogUrlFor("/contractors") },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: canonicalHref("/contractors") }],
  }),
  component: ContractorsPage,
});
