import { createFileRoute } from "@tanstack/react-router";
import { canonicalHref, ogUrlFor } from "../lib/seo";

import LeaderboardPage from "../pages/LeaderboardPage";

const title = "Quezon City FY2027 Leaderboards";
const description = "Quezon City lines ranked: largest House amounts, projects the House added, biggest increases and cuts, and totals by DPWH office — from the Budget API rows.";

export const Route = createFileRoute("/leaderboard")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: ogUrlFor("/leaderboard") },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: canonicalHref("/leaderboard") }],
  }),
  component: LeaderboardPage,
});
