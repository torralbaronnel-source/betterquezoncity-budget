import { createFileRoute } from "@tanstack/react-router";
import { canonicalHref, ogUrlFor } from "../../lib/seo";

import InfrastructurePage from "../../pages/InfrastructurePage";

const title = "Quezon City Infrastructure — FY2027 DPWH Projects";
const description = "DPWH projects for Quezon City in each stage of the FY2027 budget, the four infrastructure programs, and flood control, multi-purpose buildings, roads and schools.";

export const Route = createFileRoute("/infrastructure/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: ogUrlFor("/infrastructure") },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: canonicalHref("/infrastructure") }],
  }),
  component: InfrastructurePage,
});
