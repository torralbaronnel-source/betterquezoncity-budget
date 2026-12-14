import { createFileRoute } from "@tanstack/react-router";
import { canonicalHref, ogUrlFor } from "../lib/seo";

import LearnPage from "../pages/LearnPage";

const title = "Learn — How to Read the Budget (Quezon City)";
const description = "A citizen's guide to the budget cycle — preparation, legislation, execution, accountability — with Quezon City's FY2027 lines as the worked example.";

export const Route = createFileRoute("/learn")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: ogUrlFor("/learn") },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: canonicalHref("/learn") }],
  }),
  component: LearnPage,
});
