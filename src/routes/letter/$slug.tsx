import { createFileRoute } from "@tanstack/react-router";

import LetterDetail from "../../pages/LetterDetail";

export const Route = createFileRoute("/letter/$slug")({
  head: () => ({
    meta: [
      { title: "Write to Your Representative — Quezon City FY2027 Budget" },
      {
        name: "description",
        content:
          "Ready-to-send letter to your Quezon City House member asking for an explanation, documents, and accountability on the FY2027 DPWH projects for your district, with project annexes.",
      },
      { property: "og:title", content: "Write to Your Representative — Quezon City FY2027 Budget" },
      {
        property: "og:description",
        content:
          "Ready-to-send letter to your Quezon City House member asking for an explanation, documents, and accountability on the FY2027 DPWH projects for your district, with project annexes.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LetterDetail,
});
