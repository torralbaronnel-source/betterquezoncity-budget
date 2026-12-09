import { createFileRoute } from "@tanstack/react-router";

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
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: NepPage,
});
