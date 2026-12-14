import { createFileRoute, notFound } from "@tanstack/react-router";

import HearingVideo from "../../../pages/HearingVideo";
import { hearingVideoQueryOptions } from "../../../lib/hearings";
import { canonicalHref, capSeoText, ogUrlFor } from "../../../lib/seo";

const fallbackTitle = "Budget Hearing — Quezon City FY2027";
const fallbackDescription =
  "One FY2027 House budget hearing video: agency, date, and every deliberation topic in plain language with timestamped moments.";

export const Route = createFileRoute("/hearings/$videoId/")({
  loader: async ({ context, params }) => {
    try {
      return await context.queryClient.ensureQueryData(hearingVideoQueryOptions(params.videoId));
    } catch (err) {
      if ((err as { status?: number })?.status === 404) throw notFound();
      throw err;
    }
  },
  head: ({ loaderData, params }) => {
    const path = `/hearings/${params.videoId}`;
    const video = loaderData?.video;
    const suffix = " — Quezon City Budget Hearings";
    const title = video ? `${capSeoText(video.title, 80 - suffix.length)}${suffix}` : fallbackTitle;
    const description = video
      ? capSeoText(
          `${video.agency} FY2027 budget hearing${video.date ? ` (${video.date})` : ""}: ${video.topicCount} deliberation topics in plain language, with figures mentioned, actions committed, and timestamped video.`,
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
  component: HearingVideo,
});
