## Description

<!-- What does this PR change, and why? Link related issues/PRs, e.g. Refs #123 -->

## Type of change

- [ ] New feature
- [ ] Bug fix
- [ ] Content/data (portal config, scope, disclaimers)
- [ ] Documentation
- [ ] Refactor / chore

## Data sources

<!-- Required for data changes: name the official source(s) (BetterGov.ph Budget API endpoints, DBM, COMELEC, PSA). Amounts must be as published by the API — never estimated, split, or combined across budget versions (NEP vs House Bill are compared, never added). -->

## Testing

- [ ] `bun run build` passes
- [ ] `bun run test` passes
- [ ] `bun run lint` passes
- [ ] Affected pages verified in the browser

## Checklist

- [ ] Scope stays within this portal (Quezon City offices/districts only, per `portal.config.ts`)
- [ ] Shared (Tier B) office totals are shown whole, never split; a dash is never presented as zero
- [ ] API disclaimers are kept verbatim where the template renders them
- [ ] `vite.config.ts` / Lovable configuration untouched (configure via `portal.config.ts`)
- [ ] No credentials, tokens, or private data are committed
