import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../portal-entry.css?url";
import portalConfig from "../../portal.config";
import PortalProvider from "../components/PortalProvider";
import { Footer, Masthead } from "../components/Chrome";
import ScrollToTop from "../components/ScrollToTop";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { districtsQueryOptions, overviewQueryOptions, scopeQueryOptions } from "../lib/queries";

function NotFoundComponent() {
  return (
    <main className="page main standalone-state">
      <p className="eyebrow">404 · Page not found</p>
      <h1>This page does not exist.</h1>
      <p className="lede">The page may have moved. You can return to every Quezon City budget project.</p>
      <Link to="/" className="button button-primary">See every project</Link>
    </main>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <main className="page main standalone-state">
      <p className="eyebrow">Budget data · Connection problem</p>
      <h1>This page didn’t load.</h1>
      <p className="lede">The public Budget API could not be reached. Try again, or return to the project list.</p>
      <div className="more">
        <button
          className="button button-primary"
          onClick={() => {
            void router.invalidate();
            reset();
          }}
        >
          Try again
        </button>
        <a href="/" className="button">Go home</a>
      </div>
    </main>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  loader: async ({ context }) => {
    const [, scope] = await Promise.all([
      context.queryClient.ensureQueryData(overviewQueryOptions()),
      context.queryClient.ensureQueryData(scopeQueryOptions()),
    ]);
    await context.queryClient.ensureQueryData(districtsQueryOptions(scope));
  },
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Quezon City Budget Transparency Portal" },
      {
        name: "description",
        content: "Explore Quezon City budget projects and enacted appropriations using public BetterGov.ph data.",
      },
      { name: "author", content: "torralbaronnel-source" },
      { name: "theme-color", content: "#0b4fd9" },
      { property: "og:site_name", content: "Quezon City Budget Transparency Portal" },
      { property: "og:title", content: "Quezon City Budget Transparency Portal" },
      {
        property: "og:description",
        content: "Explore Quezon City budget projects and enacted appropriations using public BetterGov.ph data.",
      },
      { property: "og:type", content: "website" },
      ...(portalConfig.siteUrl ? [{ property: "og:url", content: portalConfig.siteUrl }] : []),
      { name: "twitter:card", content: "summary" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      ...(portalConfig.siteUrl ? [{ rel: "canonical", href: portalConfig.siteUrl }] : []),
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "preconnect", href: "https://budget.bettergov.ph", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Figtree:wght@600;700&family=Inter:ital,wght@0,400;0,500;0,600;0,700;1,400&family=JetBrains+Mono:wght@400;500&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <PortalProvider>
        <div className="app-shell">
          <ScrollToTop />
          <Masthead />
          <Outlet />
          <Footer />
        </div>
      </PortalProvider>
    </QueryClientProvider>
  );
}
