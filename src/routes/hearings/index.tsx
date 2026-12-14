import { createFileRoute } from "@tanstack/react-router";
import { canonicalHref, ogUrlFor } from "../../lib/seo";

import Hearings from "../../pages/Hearings";

const title = "Quezon City in the FY2027 Budget Hearings";
const description = "Search House budget hearing records that mention Quezon City — topics, agency answers, commitments, and timestamped moments, from the BetterGov.ph Budget API.";

export const Route = createFileRoute("/hearings/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: ogUrlFor("/hearings") },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: canonicalHref("/hearings") }],
  }),
  component: Hearings,
});
