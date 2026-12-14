import { createFileRoute, notFound } from "@tanstack/react-router";

import { DATASET_KEYS, type DatasetKey } from "../../../config";
import { projectQueryOptions } from "../../../lib/queries";
import { canonicalHref, capSeoText, ogUrlFor } from "../../../lib/seo";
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
  head: ({ loaderData, params }) => {
    const path = `/projects/${params.dataset}/${params.id}`;
    const suffix = " · Quezon City Budget";
    const title = loaderData
      ? `${capSeoText(loaderData.data.title, 80 - suffix.length)}${suffix}`
      : fallbackTitle;
    const description = loaderData
      ? capSeoText(
          `${loaderData.data.title}: compare the NEP and House bill amounts, status, source pages and public API record.`,
          160,
        )
      : fallbackDescription;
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
  component: Project,
});
