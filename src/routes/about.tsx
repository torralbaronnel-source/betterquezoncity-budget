import { createFileRoute } from "@tanstack/react-router";

import About from "../pages/About";
import { gaaQueryOptions } from "../lib/queries";

const title = "About the Quezon City Budget Data";
const description = "See the exact API queries, source documents, budget definitions, exclusions and public notices behind the Quezon City Budget Transparency Portal.";

export const Route = createFileRoute("/about")({
  loader: ({ context }) => context.queryClient.ensureQueryData(gaaQueryOptions()),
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
  component: About,
});
