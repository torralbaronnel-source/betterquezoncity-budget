import { createFileRoute, notFound } from "@tanstack/react-router";

import { DATASET_KEYS, type DatasetKey } from "../../../config";
import { projectQueryOptions } from "../../../lib/queries";
import Project from "../../../pages/Project";

const fallbackTitle = "Project Details · Quezon City Budget";
const fallbackDescription = "Check a Quezon City budget project’s NEP and House bill amounts, change, status, source-document pages and public API record.";

export const Route = createFileRoute("/projects/$dataset/$id")({
  loader: async ({ context, params }) => {
    if (!(DATASET_KEYS as readonly string[]).includes(params.dataset)) throw notFound();
    try {
      return await context.queryClient.ensureQueryData(
        projectQueryOptions(params.dataset as DatasetKey, params.id),
      );
    } catch (err) {
      // A deterministic 404 is a page that does not exist, not a connection
      // problem: route it to the not-found page instead of a retry loop.
      if ((err as { status?: number })?.status === 404) throw notFound();
      throw err;
    }
  },
  head: ({ loaderData }) => {
    const title = loaderData ? `${loaderData.data.title} · Quezon City Budget` : fallbackTitle;
    const description = loaderData
      ? `${loaderData.data.title}: compare the NEP and House bill amounts, status, source pages and public API record.`
      : fallbackDescription;
    return ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    });
  },
  component: Project,
});
