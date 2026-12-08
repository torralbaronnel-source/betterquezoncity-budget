import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";

import portalConfig from "../../portal.config";
import { PortalContext, type PortalState } from "../lib/portal-context";
import {
  budgetClient,
  districtsQueryOptions,
  overviewQueryOptions,
  scopeQueryOptions,
} from "../lib/queries";

/** Public API data is shared by every route and hydrated by the root loader. */
export default function PortalProvider({ children }: { children: ReactNode }) {
  const config = portalConfig;
  const client = budgetClient;
  const queryClient = useQueryClient();
  const overview = useSuspenseQuery(overviewQueryOptions());
  const scope = useSuspenseQuery(scopeQueryOptions());
  const districts = useSuspenseQuery(districtsQueryOptions(scope.data));

  const value: PortalState = {
    config,
    client,
    overview: { status: "ready", value: overview.data },
    scope: { status: "ready", value: scope.data },
    districts: { status: "ready", value: districts.data },
    retry: () => {
      void queryClient.refetchQueries({ queryKey: ["budget", client.base] });
    },
  };

  return <PortalContext.Provider value={value}>{children}</PortalContext.Provider>;
}
