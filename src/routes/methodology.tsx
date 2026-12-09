import { createFileRoute } from "@tanstack/react-router";

import Methodology from "../pages/Methodology";
import { documentsQueryOptions, reconciliationQueryOptions } from "../lib/queries";

const title = "Methodology — Quezon City FY2027 Budget";
const description = "How the NEP and House Bill 10858 lines are paired for Quezon City: the source documents, the status groups, and the checks against published totals.";

export const Route = createFileRoute("/methodology")({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(documentsQueryOptions()),
      context.queryClient.ensureQueryData(reconciliationQueryOptions()),
    ]),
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
  component: Methodology,
});
