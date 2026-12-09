import { createFileRoute } from "@tanstack/react-router";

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
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ReviewPage,
});
