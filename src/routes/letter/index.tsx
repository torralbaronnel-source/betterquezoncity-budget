import { createFileRoute } from "@tanstack/react-router";
import { canonicalHref, ogUrlFor } from "../../lib/seo";

import LetterPicker from "../../pages/LetterPicker";

const title = "Write to Your Representative — Quezon City FY2027 Budget";
const description = "Download a ready-to-send letter asking your Quezon City House member to explain the FY2027 DPWH projects for your district, give their documents, and account for the changes — with project annexes and source pages.";

export const Route = createFileRoute("/letter/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: ogUrlFor("/letter") },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: canonicalHref("/letter") }],
  }),
  component: LetterPicker,
});
