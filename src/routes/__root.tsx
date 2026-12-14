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
import { reportLovableError } from "../lib/lovable-error-reporting";
import { districtIds, districtsQueryOptions, districtsQueryOptionsForIds, overviewQueryOptions, scopeQueryOptions } from "../lib/queries";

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
    // Config-known districts fetch in parallel with overview/scope instead of
    // after them (one less sequential API leg in TTFB). If the scope resolves
    // to additional office districts, fetch the full union afterwards.
    const configIds = portalConfig.scope.districts ?? [];
    const districtsPromise = configIds.length
      ? context.queryClient.ensureQueryData(districtsQueryOptionsForIds(configIds))
      : Promise.resolve(null);
    const [, scope] = await Promise.all([
      context.queryClient.ensureQueryData(overviewQueryOptions()),
      context.queryClient.ensureQueryData(scopeQueryOptions()),
      districtsPromise,
    ]);
    const fullIds = districtIds(scope);
    const same = fullIds.length === configIds.length && fullIds.every((id) => configIds.includes(id));
    if (!same) {
      await context.queryClient.ensureQueryData(districtsQueryOptions(scope));
    }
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
      { property: "og:image", content: "https://budget.betterquezoncity.org/og-image.png" },
      { property: "og:image:type", content: "image/png" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: "https://budget.betterquezoncity.org/og-image.png" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/qc-media/site/betterquezoncity-emblem-64.png", type: "image/png" },
      { rel: "preconnect", href: "https://budget.bettergov.ph", crossOrigin: "anonymous" },
      { rel: "preload", href: "/fonts/inter-400.woff2", as: "font", type: "font/woff2", crossOrigin: "anonymous" },
      { rel: "preload", href: "/fonts/figtree-700.woff2", as: "font", type: "font/woff2", crossOrigin: "anonymous" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

const WEBSITE_LD = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Quezon City Budget Transparency Portal",
  url: "https://budget.betterquezoncity.org",
  inLanguage: "en-PH",
  publisher: {
    "@type": "Organization",
    name: "Better Quezon City",
    url: "https://betterquezoncity.org",
  },
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: WEBSITE_LD }} />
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
          <Masthead />
          <Outlet />
          <Footer />
        </div>
      </PortalProvider>
    </QueryClientProvider>
  );
}
