import { createFileRoute } from "@tanstack/react-router";
import { canonicalHref, ogUrlFor } from "../lib/seo";

import IndicatorsPage from "../pages/IndicatorsPage";
import { gaaQueryOptions } from "../lib/queries";

const title = "Quezon City Indicators — Population and Budget";
const description = "Quezon City beside its budget: PSA census population counts and growth, FY2027 infrastructure totals per resident from the Budget API, and enacted programs naming the city by year.";

export const Route = createFileRoute("/indicators")({
  loader: ({ context }) => context.queryClient.ensureQueryData(gaaQueryOptions()),
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: ogUrlFor("/indicators") },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: canonicalHref("/indicators") }],
  }),
  component: IndicatorsPage,
});
