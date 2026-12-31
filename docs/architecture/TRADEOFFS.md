# Trade-offs

Three lists that must not be confused: what ONE refuses to do, what was simplified, and what is actually debt.

## Deliberately absent

| Not built | Why |
|---|---|
| More than one active project | It is the product |
| Streaks, points, badges | They reward opening the app |
| Priorities, dates or boards for ideas | The vault would become a second backlog |
| Typed-in percentages | Progress is counted from milestones |
| Commits as progress | Activity is not shipping |
| Private repository access | Classic OAuth scopes would require write access |
| Enforced waiting before leaving | Leaving is sometimes right |
| Third-party analytics | A daily hash and SQL answer the questions we have |

## Acceptable simplifications

| Simplification | Revisit when |
|---|---|
| Rate limits in Postgres, fixed windows (up to twice the limit across a boundary) | It appears in slow query statistics |
| 100 rows on history and shipped pages, 200 ideas, no paging | Somebody reaches it |
| Migrations applied by hand | More than one person deploys |
| Native `<dialog>` in place of a dialog library | We need menus or comboboxes |
| Landing page is dark only | Never, probably; it keeps the page static |
| Onboarding answers are lost on reload | Analytics show people dropping out mid-form |

## Technical debt

1. **Weekly email caps at 60 recipients a run**, with no retry for failed sends.
2. **No error monitoring.** Errors go to platform logs only.
3. **Validation limits exist twice**, in Zod and SQL. Tests cover both sides, but nothing generates one from the other.
4. **Generated types are committed.** Run `npm run db:types` after each migration; CI doesn't check for drift.
5. **Status codes for hidden pages.** `/shipped/{id}` for a missing record shows "Nothing here" but may answer 200, because the layout has already started streaming.

## Security risks accepted for now

See "Known limitations" in [SECURITY.md](SECURITY.md). The two to fix first are inline scripts in the CSP and the missing per-account storage quota.

## Built but not exercised against the real service

These need credentials that weren't available during the build:

- GitHub login and the GitHub connection flow. The state check, exchange and encryption exist; encryption is unit tested; no real OAuth round trip has run.
- OpenAI milestone drafts. Parsing and failure handling are tested with stubbed responses.
- Resend. The cron, claim and unsubscribe flows are tested against the real database with only Resend's endpoint stubbed.

Linking a public repository by URL **was** exercised against the live GitHub API.
