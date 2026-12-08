import { createFileRoute } from "@tanstack/react-router";

import { DATASET_KEYS, type DatasetKey } from "../../../config";
import { projectQueryOptions } from "../../../lib/queries";
import Project from "../../../pages/Project";

const title = "Project Details · Quezon City Budget";
const description = "Check a Quezon City budget project’s NEP and House bill amounts, change, status, source-document pages and public API record.";

export const Route = createFileRoute("/projects/$dataset/$id")({
  loader: ({ context, params }) => {
    if (!(DATASET_KEYS as readonly string[]).includes(params.dataset)) return null;
    return context.queryClient.ensureQueryData(
      projectQueryOptions(params.dataset as DatasetKey, params.id),
    );
  },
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
  component: Project,
});
