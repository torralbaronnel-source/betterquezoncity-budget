import { createFileRoute } from "@tanstack/react-router";

import Hearings from "../../pages/Hearings";

const title = "Quezon City in the FY2027 Budget Hearings";
const description = "Search House budget hearing records that mention Quezon City — topics, agency answers, commitments, and timestamped moments, from the BetterGov.ph Budget API.";

export const Route = createFileRoute("/hearings/")({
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
  component: Hearings,
});
