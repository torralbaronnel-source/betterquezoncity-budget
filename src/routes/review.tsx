import { createFileRoute } from "@tanstack/react-router";
import { canonicalHref, ogUrlFor } from "../lib/seo";

import ReviewPage from "../pages/ReviewPage";

const title = "Review Quezon City DPWH Projects";
const description = "Citizen reviewer for Quezon City DPWH projects: pick your legislative district, work the House-insertion and NEP-only queues, verify amounts against source pages, and save verdicts on your device.";

export const Route = createFileRoute("/review")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: ogUrlFor("/review") },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: canonicalHref("/review") }],
  }),
  component: ReviewPage,
});
