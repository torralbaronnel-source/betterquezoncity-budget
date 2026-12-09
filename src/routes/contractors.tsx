import { createFileRoute } from "@tanstack/react-router";

import ContractorsPage from "../pages/ContractorsPage";

const title = "Contractors — Quezon City Budget";
const description = "The Budget API carries no contractor field, so no ranking is invented here: where Quezon City's PhilGEPS awardee records and the national contractors view actually live.";

export const Route = createFileRoute("/contractors")({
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
  component: ContractorsPage,
});
