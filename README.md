# Quezon City Budget Transparency Portal

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Data: BetterGov.ph Budget API](https://img.shields.io/badge/Data-BetterGov.ph%20Budget%20API-0b4fd9)](https://budget.bettergov.ph/docs)
[![Stack: TanStack Start + React 19](https://img.shields.io/badge/Stack-TanStack%20Start%20%2B%20React%2019-61dafb)](https://tanstack.com/start)

Every FY 2027 budget project for **Quezon City, Metro Manila** in the National Expenditure Program (NEP) and the House bill (House Bill 10858): what each version gives, what was added or dropped, and the page of the source document for each figure. Beside it, the enacted budgets of 2020–2026 for the same area.

All figures come from the public [BetterGov.ph Budget API](https://budget.bettergov.ph/docs), the same data behind [budget.bettergov.ph](https://budget.bettergov.ph). Amounts are as published, not spending.

This repository is the maintained main copy of the portal. [betterquezoncity-budget-legacy](https://github.com/torralbaronnel-source/betterquezoncity-budget-legacy) is an earlier copy of the same portal, kept for reference.

## What the portal shows

| Page | What is on it |
| --- | --- |
| **Projects** (`/`) | Headline figures for 2027; the DPWH offices in scope, each with its figures and the legislative districts it serves (a shared office's money is shown once, never split); the comparison statuses; and every project with search, filters, sorting and a CSV download. Filters live in the URL, so a filtered list can be shared. |
| **Budgets 2020–2026** (`/gaa`) | The enacted budgets (GAA) for the same area: each DPWH office's budget year by year, and every program or project in any department whose name names Quezon City, with search and CSV download. |
| **A project** (`/projects/:dataset/:id`) | The amount in every version, with a link to the exact PDF page, how the two versions were matched, and why the project is in this portal. |
| **About the data** (`/about`) | Every query the portal asks the API, with counts and a link to check each one; every line excluded by hand, with its reason; the source documents and the notices. |

## How this portal decides what is its own

Set in [`portal.config.ts`](portal.config.ts), the one file a fork edits:

- **Offices** — every DPWH line listed under `Quezon City 1st District Engineering Office` and `Quezon City 2nd District Engineering Office`. The 1st serves districts 1, 2, 5 and 6; the 2nd serves 3 and 4. A shared office's money is shown once, whole, never split between districts.
- **Place name** — every line in the four programs (DPWH, farm-to-market roads, health facilities, irrigation) whose title names "Quezon City" in region NCR, or gives no region. This catches Central Office lines.
- **Districts** — cards for `leg:quezon-city:1st` through `6th`, with their representatives.
- **Exclusions** — none at launch. Any line removed by hand is listed with its reason on the About page; nothing is hidden silently.

## Data snapshots (fewer API reads)

The portal reads build-time snapshots from `src/qc-data/` for data that every page needs, instead of calling the public Budget API on every server render or page view:

- `qc-root-snapshot.json` - overview, resolved QC scope, six district cards
- `qc-gaa-snapshot.json` - every QC-named GAA program family (all 38 departments)
- `qc-bicam-snapshot.json` - bicam summary, recent changes, QC decided lines (no 5-minute polling; the conference report is final)
- `qc-senate-2027.json`, `qc-reviews.json` - Senate and Project Reviewer snapshots

`scripts/fetch-portal-snapshot.mjs` refreshes the first three (skips when < 20 h old; `npm run snapshot` forces a refresh). It runs in `prebuild`, and `.github/workflows/sync-portal-snapshots.yml` opens a daily CI-checked refresh PR (approve + merge to apply). User-initiated lookups (hearing search, project details, per-project bicam lines) still use the Budget API, with short in-memory caching.

## Rules these figures keep

- The NEP and the House bill are two versions of one budget: they are **compared, never added**.
- A dash means "this document has no such line", never zero.
- "In the House bill only" and "In the NEP only" are **candidates to check**, not confirmed insertions or deletions.
- Disclaimers are printed from the API response itself, so their wording cannot drift from budget.bettergov.ph.
- Enacted amounts (2020–2026) are appropriations — the authority to spend, not spending.

## Run it locally

This copy was migrated to Lovable (TanStack Start). You need Node.js and npm — or Bun, since `bun.lock` is committed:

```bash
npm install        # or: bun install
npm run dev
npm run build
npm run lint
npm test           # vitest checks in src/test/ (routing and budget rules)
```

Note: the upstream template's `npm run setup` / `npm run check` scripts are not included in this Lovable-migrated copy; `portal.config.ts` remains the source of truth for the portal's scope. For the upstream template and its walkthrough, see [Start Your Budget Portal](https://lgu.bettergov.ph/budget-guide).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/8401b33d-d8e7-4d36-a404-beee189817da).

- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.
- Keep [`vite.config.ts`](vite.config.ts) as it is: it delegates to `@lovable.dev/vite-tanstack-config` (TanStack Start, Tailwind, path aliases, port/host detection). Do not add those plugins manually.
- After the portal is published, set `siteUrl` in `portal.config.ts` to its live URL and push again, so link previews point at the right address.

## Listing in the BetterGov.ph directory

Once live, this portal is added to `BUDGET.md` in [jmacj/better-lgu-directory](https://github.com/jmacj/better-lgu-directory) as a standalone portal (PR title: `Add Quezon City budget portal to directory`). The Quezon City row in that directory's `README.md` is adopted by [@torralbaronnel-source](https://github.com/torralbaronnel-source).

## Contributing

Fork the repository and open a branch, or make the change in Lovable and let it sync to `main`. Before submitting, run `npm run lint`, `npm test` and `npm run build`, and keep the data rules above: show the API's figures as published, compare the NEP and the House bill without adding them, and never hide a project silently. For template changes, use the upstream repository: [bettergovph/transparency-portal](https://github.com/bettergovph/transparency-portal).

## Credit and license

Fork of [bettergovph/transparency-portal](https://github.com/bettergovph/transparency-portal), migrated to and maintained in Lovable by [@torralbaronnel-source](https://github.com/torralbaronnel-source). Released under the **MIT License** — see [`LICENSE`](LICENSE), which carries both the upstream BetterGov.ph copyright notice and the maintainer's.

Budget documents are works of the Philippine government; comparison data carries the notices printed on every page.
