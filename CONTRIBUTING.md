# Contributing to the Quezon City Budget Portal

Community contributions are welcome. This portal is a Quezon City
instance of the BetterGov.ph transparency-portal template (MIT) and
reads budget data live from the BetterGov.ph Budget API — it has no
backend or database of its own. See `AGENTS.md` for project-specific
agent/developer notes (including Lovable/Vite configuration rules).

## Development setup

```bash
bun install
bun run dev        # http://localhost:8080
bun run build
bun run test
bun run lint
```

Quezon City scope (offices, districts, place search) lives in
`portal.config.ts` — configure the portal there, not in
`vite.config.ts`.

## Fork workflow

1. **Fork** this repository on GitHub.
2. Clone your fork and add the upstream remote:
   ```bash
   git clone https://github.com/<you>/betterquezoncity-budget.git
   cd betterquezoncity-budget
   git remote add upstream https://github.com/torralbaronnel-source/betterquezoncity-budget.git
   ```
3. Create a branch from up-to-date `main`:
   ```bash
   git fetch upstream
   git checkout -b feat/short-slug upstream/main
   ```
   Branch prefixes: `feat/`, `fix/`, `sync/`, `docs/`, `chore/`.
4. Make your change, then run `bun run build`, `bun run test`, and
   `bun run lint`, and verify the affected pages in a browser.
5. Commit using the message template below (a copy is in `.gitmessage`;
   enable it with `git config commit.template .gitmessage`).
6. Push your branch to your fork and open a **pull request** against
   `main`. Fill in the PR template completely — especially data sources
   and testing. A maintainer (`@torralbaronnel-source`) reviews every
   pull request, and contributions are merged only after maintainer
   approval and passing CI (build, test, lint).

## Commit message template (push format)

```
<type>: <short imperative summary>

<optional body: what changed and why; name data sources)

<optional footer: Refs #<issue-or-pr>>
```

Types: `Add`, `Sync`, `Fix`, `Update`, `Remove`, `Docs`.

Examples:

```
Add Quezon City budget portal to directory
Enlarge masthead logo
Fix cross-request promise failures during page loads
```

## Data rules (do not break these)

- Amounts, statuses, and labels are the API's, row for row. Never
  estimate, split shared office totals, or add budget versions together
  (NEP and House Bill are compared, never added).
- A dash means the document has no such line — never present it as zero.
- One-version-only projects are candidates to check, not findings.
- Keep API disclaimers verbatim where the template renders them.
- Never commit credentials, tokens, or private data.

## License

By contributing, you agree your contributions are licensed under the
repository's MIT license.
