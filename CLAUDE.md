# CLAUDE.md - Beema Health project guide for Claude Code

Read `AGENTS.md` first - it is the authoritative engineering guide. This file contains Claude Code-specific context and mirrors the always-apply Cursor rule (`beemahealth-core.mdc`).

---

## Company & product

**Beema Health** ([beemahealth](https://beemahealth/)) - HIPAA-aligned telehealth medical weight-loss.

**Live product:** This repo is the **marketing/SEO site**. [Bask](https://bask.co/) owns **intake** (one long questionnaire - do not split “eligibility” vs “intake”), checkout, backend, and the patient portal (Hive login). Marketing CTAs → Bask via `resolveCta()`.

**Compliance:** HIPAA. Do not put PHI in browser storage on this site. **LegitScript certified** (August 2026) - paid ads unblocked; see `docs/features/legitscript.md`.

**Current phase:** **Launched.** Do not describe an in-house `/qualify` → `/intake` → `/consent` → `/dashboard` funnel as the product. Leftover code for that lives in-repo as **legacy** only - `docs/BACKEND-DEFERRED.md`.

**Business facts (stated by Matt, 2026-10-12):** Beema serves all 50 states. Cash-pay only: we never bill Medicare, Medicaid, or any insurance. Bask is the contracting entity. Bask integrates affiliate/referral platforms (GrowSurf and others).

**Planned growth programs (not built, legal review pending):** patient referral program, influencer/affiliate program, and a paid "share your story" video program, all modeled on Trava (taketrava.com). Do not build or publish copy for these until the 50-state review and Bask answers are done. They touch HIPAA authorization, FTC endorsement disclosure, and state patient-brokering / fee-splitting law. A Facebook group is deprioritized. Status and open questions: `docs/features/growth-programs-legal.md` if it exists, otherwise ask Matt.

---

## Production mindset (non-negotiable)

- Nothing is a prototype. Write as if this ships today.
- Error handling, validation, tests, security, and copy quality are included on every change.
- **Never store PHI in `localStorage` or `sessionStorage`.**
- No PHI in logs, analytics, or ad pixels.
- **Dev server is user-owned.** Never start, stop, restart, or kill `npm run dev`, `npm run dev:backend`, or any related process (Vite, Docker API stack, port killers). Ask the user if the server is down; do not launch or tear it down yourself.

---

## Stack

| Layer | Tech | Role |
|-------|------|------|
| Marketing frontend | React 19, TanStack Start/Router, Tailwind, shadcn/ui, Vitest | **Live** - primary work in this repo |
| Intake / checkout / portal | Bask (+ Hive) | **Live** - outside this repo |
| `backend/` Django | Django 5, DRF, PostgreSQL | **Legacy only** - see `docs/BACKEND-DEFERRED.md` |

---

## Local sessions vs remote work

Matt reviews local work on his computer. Staging is for work he cannot inspect locally.

**Local sessions (default):** Cursor, Claude Code, Grok, and other agents on Matt's computer stay local. Make the change, run tests, and leave it uncommitted unless he asks to commit. Do not push, open a PR, dispatch Combined staging, or run `./deploy-frontend-staging.sh` unless he explicitly asks in that session. Completion does not require a PR or staging link. Stay on the current branch in this existing local repo copy.

**Remote / unattended work:** Slack requests that ask Grok (or another agent) to make site changes, including `@build`, and automations such as the weekly blog pipeline, must publish to staging because Matt will not be at the computer. Use a focused branch or isolated worktree, preserve existing uncommitted work, commit and push scoped changes, open or update a non-draft PR against `main` (blog automation may register a `staging-input/blog/*` snapshot instead), wait for Combined staging, and verify the changed pages plus `/staging-deployment.json`. Never merge the PR or deploy to production automatically unless instructed via Slack or other methods. A PR alone is not completion. Report the PR or staging-input link, staging link, test results, and outstanding issues. See `docs/features/pr-staging-deployment.md` when that file exists.

`/discover-feature` remains available for nontrivial discovery.

---

## Workflow on every task

### 1. Orient - read before coding

| Topic | Doc |
|-------|-----|
| Input validation (marketing UI) | `docs/INPUT_VALIDATION_TESTS.md` |
| Color scheme | `src/lib/design-tokens.ts`, `src/styles.css` |
| Compliance / PHI / HIPAA | `docs/HIPAA.md` |
| **LegitScript / launch / Bask intake** | `docs/features/legitscript.md` |
| **Analytics & tracking** | `docs/features/analytics.md` |
| **Landing pages** | `docs/features/landing-pages.md` |
| **Treatment pages + CTA → Bask** | `docs/features/treatment-pages.md` |
| **Learn library (`/learn/`)** | `docs/features/learn.md` |
| **BMI calculator** | `docs/features/bmi-calculator.md` |
| **Homepage / hero** | `docs/features/homepage.md` |
| **SEO / GEO audits & tooling** | `claude-seo` plugin - see "SEO tooling" below |
| Legacy Django / old funnel routes | `docs/BACKEND-DEFERRED.md` - only if the user asks |

Match existing patterns. Prefer minimal, focused diffs. If docs and code disagree, tell the user - do not silently fix either side.

### SEO tooling

The [`claude-seo`](https://github.com/AgriciDaniel/claude-seo) plugin is installed globally in Claude Code. Use it for SEO/GEO work instead of ad hoc checks:

- `/seo audit <url>` - full site audit
- `/seo page <url>` - single-page deep dive
- `/seo schema <url>` - Schema.org / JSON-LD validation
- `/seo sitemap` - validates `public/sitemap.xml`
- `/seo geo <url>` - AI Overviews / ChatGPT / Perplexity citability

Only point it at public marketing routes (`/`, `/how-it-works`, `/safety`, treatment pages) - never at Bask/Hive or leftover non-marketing routes. Treat its output as PR input, not something to auto-apply.

### Feature docs

`docs/features/` has one doc per platform feature area.

**Discrepancy check:** When working in a feature area that has a `docs/features/` doc, skim it against the actual code. If anything is wrong or out of date, tell the user what the doc says, what the code actually does, and your recommendation. Do not silently fix either side - wait for the user to decide.

**Missing doc:** Before finishing any task that adds or significantly changes a feature, check if a doc exists. If not, ask: **"Should I create a feature doc for [feature name] in `docs/features/`?"** Do not create it without asking first.

### 2. Implement with defense in depth

Marketing-site inputs:

```
UI route/component → field validators → external non-PHI destination if any
```

Bask owns intake validation and PHI. Do not route new product intake through legacy `qualify-steps` / `intake-steps` / Django unless the user asks.

### 3. Test before finishing

```bash
npm test             # frontend (Vitest) - preferred, default
npx tsc --noEmit     # required when any TS/TSX changed - not optional
# ESLint on changed files only (not npm run lint project-wide):
FILES=$(git diff --name-only --diff-filter=ACMR HEAD -- '*.ts' '*.tsx')
[ -n "$FILES" ] && echo "$FILES" | xargs npx eslint
```

Report in chat: test count + pass/fail, ESLint result, `tsc --noEmit` result - all on changed files. Fix regressions; do not skip failures. Add tests when behavior is new or uncovered.

### 4. Do not edit agent docs without approval

If `AGENTS.md` or `.cursor/rules/*` disagrees with the code, tell the user, propose the fix, and wait for approval.

---

## New user input checklist (marketing site)

- [ ] Validator in `src/lib/form-validation.ts` or `src/lib/address-validation.ts` when applicable
- [ ] Tests with SQL injection, XSS, path traversal, command injection, overflow for strict fields
- [ ] No PHI in storage, logs, or pixels

---

## Design system

Raw palette: **`src/styles.css`** (oklch values in `:root`).
Usage: **`src/lib/design-tokens.ts`** - import from here, never hardcode ad hoc colors.

---

## Code conventions

- **DRY / single source of truth (non-negotiable):** Any value used in more than one place (URLs, social profiles, prices, phone/email, legal names, IDs, route paths, copy strings, test expectations) is defined once in a named constant in `src/lib/` and imported everywhere, including JSON-LD, tests, and docs examples. Never paste the same literal into a second file. Before changing such a value, grep the whole repo for it (not just `src/`) and, if it is duplicated, consolidate into one constant as part of the change. Existing examples: `src/lib/social-profiles.ts`, `contact-info.ts`, `google-business.ts`, `legitscript.ts`, `SITE_URL` in `seo.ts`. Tests import the constant rather than re-typing the literal.
- **No em dashes:** Never use the Unicode em dash (U+2014) in source, comments, UI copy, meta, JSON-LD, or tests. Use a spaced hyphen ` - `, a plain `-`, or rephrase. See `.cursor/rules/no-em-dashes.mdc` and `AGENTS.md`.
- Frontend routes: file-based in `src/routes/` - see `src/routes/README.md`. Do not create `src/pages/`.
- Commits: local sessions commit only when Matt asks. Remote Slack and automation runs commit scoped changes as part of the staging path. No `--no-verify`, no force-push to main.
- Dev server: user-owned - never start, stop, restart, or kill it.
- Scope: smallest correct diff. No drive-by refactors.
- **Launched + Bask intake + LegitScript certified.** CTAs: `resolveCta(CTA_IDS.x)` → Bask **intake**. Seal: `src/lib/legitscript.ts`. See `docs/features/legitscript.md` and `docs/features/treatment-pages.md`.

---

## Common commands

**Dev server:** User-owned. Never run `npm run dev` / `npm run dev:backend`, and never kill or restart an existing server. Reference only:

| Command | Purpose |
|---------|---------|
| `npm run dev` | Marketing frontend → http://localhost:8080 (**user runs this**) |
| `npm test` | Frontend tests (Vitest) - preferred default |
| `npx tsc --noEmit` | TypeScript check - required after any TS/TSX change |

---

**Authoritative docs:** `AGENTS.md`, `docs/features/legitscript.md`, `docs/INPUT_VALIDATION_TESTS.md` (frontend), `docs/BACKEND-DEFERRED.md` (legacy only)

## Shared staging integration (required)
- Production source of truth: main. Before starting remote work, fetch main and inspect existing open PRs/registered staging inputs for overlap. Implement each remote change on its independent source branch.
- Never build and push directly to BeemaHealth/beemahealth-staging. The trusted Combined staging workflow is the only supported artifact publisher. It integrates current same-repository non-draft PRs targeting main and staging-input/blog/* or staging-input/manual/* refs, runs tests and publishes a manifest of exact included commits and HTML hashes.
- Local Cursor/Claude/Grok sessions: stay local. Do not open a PR, dispatch Combined staging, or run `./deploy-frontend-staging.sh` unless Matt explicitly asks to publish or deploy.
- Slack `@build` and other Slack-requested site changes: open or update a normal non-draft PR targeting main; do not call the local manual snapshot script from a PR checkout. Review the current combined staging site, approve only the intended PR revision, synchronize/retest before merging only that PR. Never merge staging-input refs or the combined integration commit into main.
- When Matt explicitly asks a local session to register the current working tree: run ./deploy-frontend-staging.sh without modifying its real index or committing to main. Run ./deploy-frontend-staging.sh --clear to withdraw the manual input after merging/rejecting it. Only run it on the intended working tree; ignored files are not included. Do not put credentials, patient records, or unrelated personal work in the repository.
- Blog automation: register its allowlisted tested source snapshot and verify the combined staging manifest and actual blog page. Approval is bound to the rendered page and source revision. Retire the exact blog input after verified production release.
- If branches conflict, the combined build stops without modifying the live staging artifact. Inspect the workflow log, resolve the conflict in the appropriate independent source branch, rerun tests, and reconcile. No silent overwrite or force-push to main.
- One combined preview may contain pending changes that are not approved; never treat approval of a staging page as approval for unrelated PRs. Production deployment must contain only individually approved changes.
