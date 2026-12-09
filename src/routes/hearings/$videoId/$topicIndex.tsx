import { createFileRoute } from "@tanstack/react-router";

import HearingTopic from "../../../pages/HearingTopic";

export const Route = createFileRoute("/hearings/$videoId/$topicIndex")({
  head: () => ({
    meta: [
      { title: "Hearing Topic — Quezon City FY2027 Budget Hearings" },
      {
        name: "description",
        content:
          "Plain-language minutes of one FY2027 budget hearing topic: what was asked, the agency's answer, figures mentioned, actions committed, and the speaker-labelled thread with video timestamps.",
      },
      { property: "og:title", content: "Hearing Topic — Quezon City FY2027 Budget Hearings" },
      {
        property: "og:description",
        content:
          "Plain-language minutes of one FY2027 budget hearing topic: what was asked, the agency's answer, figures mentioned, actions committed, and the speaker-labelled thread with video timestamps.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: HearingTopic,
});
