import { createFileRoute, notFound } from "@tanstack/react-router";

import { DATASET_KEYS } from "../../config";
import DatasetPage from "../../pages/DatasetPage";

export const Route = createFileRoute("/infrastructure/$dataset")({
  beforeLoad: ({ params }) => {
    if (!(DATASET_KEYS as readonly string[]).includes(params.dataset)) throw notFound();
  },
  head: () => ({
    meta: [
      { title: "Quezon City Infrastructure Program — FY2027" },
      {
        name: "description",
        content: "One FY2027 infrastructure program for Quezon City: NEP and House bill totals, second- against third-reading sums, largest projects and changed lines.",
      },
      { property: "og:title", content: "Quezon City Infrastructure Program — FY2027" },
      { property: "og:description", content: "One FY2027 infrastructure program for Quezon City: totals, readings, largest projects and changed lines." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DatasetPage,
});
