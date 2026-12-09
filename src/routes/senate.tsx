import { createFileRoute } from "@tanstack/react-router";

import SenatePage from "../pages/SenatePage";

const title = "Quezon City in the Senate FY2027 Budget";
const description = "Quezon City lines in the Senate Committee Report and second reading of HB 10858: NEP, House bill and Senate amounts by office, searchable and downloadable.";

export const Route = createFileRoute("/senate")({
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
  component: SenatePage,
});
