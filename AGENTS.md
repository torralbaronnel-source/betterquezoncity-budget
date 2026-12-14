<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Architecture

- Use TanStack Start routes and TanStack Query loaders for the public BetterGov.ph Budget API; this portal intentionally has no database, authentication, or private server state because all source data is public and external.
- SEO: every leaf route's `head()` must set a unique title/description plus og:url and a self-canonical on this portal's own origin (`PORTAL_ORIGIN`/`canonicalHref`/`ogUrlFor` in src/lib/seo.ts — budget.betterquezoncity.org). Never canonicalize to `portalConfig.siteUrl` (that is the main-portal apex, kept only for printed letter URLs). Dynamic routes (projects, letters, infrastructure datasets, hearings) derive titles from loader data/params; hearing routes have loaders so SSR sends real content + titles. `scripts/generate-sitemap.mjs` (prebuild) regenerates public/sitemap.xml (static routes + all project pages); keep its scope/exclusion in sync with portal.config.ts.
