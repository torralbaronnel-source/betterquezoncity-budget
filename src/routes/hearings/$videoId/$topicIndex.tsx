import { createFileRoute, notFound } from "@tanstack/react-router";

import HearingTopic from "../../../pages/HearingTopic";
import { hearingTopicQueryOptions } from "../../../lib/hearings";
import { canonicalHref, capSeoText, ogUrlFor } from "../../../lib/seo";

const fallbackTitle = "Hearing Topic — Quezon City FY2027 Budget Hearings";
const fallbackDescription =
  "Plain-language minutes of one FY2027 budget hearing topic: what was asked, the agency's answer, figures mentioned, actions committed, and the speaker-labelled thread with video timestamps.";

export const Route = createFileRoute("/hearings/$videoId/$topicIndex")({
  loader: async ({ context, params }) => {
    // Only canonical decimal indexes: Number("1e0"), Number("00"), Number("0x1")
    // and Number(" 1") all equal 1, which made every alias a 200 page with a
    // self-canonical on the alias URL. Reject them so one topic has one URL.
    if (!/^(0|[1-9]\d*)$/.test(params.topicIndex)) throw notFound();
    const index = Number(params.topicIndex);
    if (!Number.isSafeInteger(index)) throw notFound();
    try {
      return await context.queryClient.ensureQueryData(hearingTopicQueryOptions(params.videoId, index));
    } catch (err) {
      if ((err as { status?: number })?.status === 404) throw notFound();
      throw err;
    }
  },
  head: ({ loaderData, params }) => {
    const path = `/hearings/${params.videoId}/${params.topicIndex}`;
    const topic = loaderData?.topic;
    const suffix = " — Budget Hearing | Quezon City";
    const title = topic ? `${capSeoText(topic, 80 - suffix.length)}${suffix}` : fallbackTitle;
    const description = loaderData
      ? capSeoText(
          `${topic}: ${loaderData.summary || fallbackDescription}`,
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
  component: HearingTopic,
});
