import { createFileRoute } from "@tanstack/react-router";

import BicamPage from "../pages/BicamPage";
import { bicamChangesQueryOptions, bicamQcDecidedQueryOptions, bicamSummaryQueryOptions } from "../lib/bicam";
import { canonicalHref, ogUrlFor } from "../lib/seo";

const title = "Bicam Transparency — Quezon City FY2027 Budget, Live";
const description =
  "Watch the FY2027 bicameral conference livestream (INQUIRER.net, Dec 12–13) and track every approved line: BetterGov's live bicam decisions synced here, with Quezon City lines linked to project pages.";

export const Route = createFileRoute("/bicam")({
  // Warm the live bicam queries server-side; failures are non-fatal (the
  // page shows per-section errors and the livestream regardless).
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(bicamSummaryQueryOptions()).catch(() => null),
      context.queryClient.ensureQueryData(bicamChangesQueryOptions()).catch(() => null),
      context.queryClient.ensureQueryData(bicamQcDecidedQueryOptions()).catch(() => null),
    ]);
  },
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: ogUrlFor("/bicam") },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: canonicalHref("/bicam") }],
  }),
  component: BicamPage,
});
