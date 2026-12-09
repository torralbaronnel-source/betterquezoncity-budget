import { createFileRoute } from "@tanstack/react-router";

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
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LeaderboardPage,
});
