import { createFileRoute } from "@tanstack/react-router";

import Home from "../pages/Home";

const title = "Quezon City FY 2027 Budget Projects";
const description = "Compare every Quezon City project in the FY 2027 NEP and House Bill 10858, with amounts, offices, districts, source pages and CSV downloads.";

export const Route = createFileRoute("/")({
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
  component: Home,
});
