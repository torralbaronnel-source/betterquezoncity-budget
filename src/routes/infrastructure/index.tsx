import { createFileRoute } from "@tanstack/react-router";

import InfrastructurePage from "../../pages/InfrastructurePage";

const title = "Quezon City Infrastructure — FY2027 DPWH Projects";
const description = "DPWH projects for Quezon City in each stage of the FY2027 budget, the four infrastructure programs, and flood control, multi-purpose buildings, roads and schools.";

export const Route = createFileRoute("/infrastructure/")({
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
  component: InfrastructurePage,
});
