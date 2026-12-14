import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  // One client per request: a module-level QueryClient leaks cached data between SSR requests.
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    // Lets Query own freshness; set caching defaults on the QueryClient, not the router.
    defaultPreloadStaleTime: 0,
  });

  // Dehydrate loader-warmed queries into the SSR HTML and hydrate them on the
  // client. Without this, the client starts with an empty QueryClient and
  // refetches: static data matches the server by luck, but live data (bicam
  // totals/decisions) differs by the time hydration runs and React reports a
  // text mismatch. wrapQueryClient is false because __root.tsx already
  // provides the QueryClientProvider.
  setupRouterSsrQueryIntegration({
    router,
    queryClient,
    wrapQueryClient: false,
  });

  return router;
};
