import { createFileRoute } from "@tanstack/react-router";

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
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LearnPage,
});
