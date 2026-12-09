import { createFileRoute } from "@tanstack/react-router";

import DisclaimerPage from "../pages/DisclaimerPage";

const title = "Disclaimer — Quezon City Budget";
const description = "Independent-analysis notice for the Quezon City budget portal: the API's disclaimers in full, how to read candidate changes, and where the official documents govern.";

export const Route = createFileRoute("/disclaimer")({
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
  component: DisclaimerPage,
});
