import { createFileRoute } from "@tanstack/react-router";
import { canonicalHref, ogUrlFor } from "../lib/seo";

import NepPage from "../pages/NepPage";

const title = "Quezon City in the NEP 2027";
const description = "Every Quezon City line in the FY2027 National Expenditure Program as submitted, largest first, with the House bill amounts beside them for comparison.";

export const Route = createFileRoute("/nep")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: ogUrlFor("/nep") },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: canonicalHref("/nep") }],
  }),
  component: NepPage,
});
