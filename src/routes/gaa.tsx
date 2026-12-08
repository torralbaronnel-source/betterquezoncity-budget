import { createFileRoute } from "@tanstack/react-router";

import Enacted from "../pages/Enacted";
import { gaaQueryOptions } from "../lib/queries";

const title = "Quezon City Enacted Budgets 2020–2026";
const description = "Explore Quezon City programs and DPWH office appropriations in the 2020–2026 General Appropriations Acts, with filters and CSV downloads.";

export const Route = createFileRoute("/gaa")({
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
  component: Enacted,
});
