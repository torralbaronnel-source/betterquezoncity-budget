import { createFileRoute } from "@tanstack/react-router";

import TermsPage from "../pages/TermsPage";

const title = "Terms of Use — Quezon City Budget";
const description = "Terms for the Quezon City budget portal: free public reuse with attribution to the original source, and the standing notes on the data.";

export const Route = createFileRoute("/terms")({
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
  component: TermsPage,
});
