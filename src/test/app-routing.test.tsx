import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it.each([
    ["/", "/"],
    ["/districts", "/districts"],
    ["/gaa", "/gaa"],
    ["/about", "/about"],
    ["/projects/dpwh/house-reading%3A1", "/projects/$dataset/$id"],
  ])("matches the migrated page for %s", (path, expectedRoute) => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes(path);

    expect(matches.at(-1)?.routeId).toBe(expectedRoute);
    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });
});
