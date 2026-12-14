import { createFileRoute, notFound } from "@tanstack/react-router";

import { DATASET_KEYS } from "../../config";
import DatasetPage from "../../pages/DatasetPage";
import { canonicalHref, ogUrlFor } from "../../lib/seo";

const DATASET_LABELS: Record<string, string> = {
  dpwh: "DPWH",
  fmr: "FMR (Farm-to-Market Roads)",
  hfep: "HFEP (Health Facilities)",
  nia: "NIA (Irrigation)",
};

export const Route = createFileRoute("/infrastructure/$dataset")({
  beforeLoad: ({ params }) => {
    if (!(DATASET_KEYS as readonly string[]).includes(params.dataset)) throw notFound();
  },
  head: ({ params }) => {
    const path = `/infrastructure/${params.dataset}`;
    const label = DATASET_LABELS[params.dataset] ?? params.dataset.toUpperCase();
    const title = `${label} Projects in Quezon City — FY2027`;
    const description = `Quezon City ${label} projects in the FY2027 budget: NEP and House bill totals, second- against third-reading sums, largest projects and changed lines.`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:url", content: ogUrlFor(path) },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        { name: "twitter:card", content: "summary" },
      ],
      links: [{ rel: "canonical", href: canonicalHref(path) }],
    };
  },
  component: DatasetPage,
});
