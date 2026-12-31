# API design

ONE has two kinds of server entry point. **Server actions** handle everything a signed-in person does in the interface. **Route handlers** exist only where something other than our own interface calls in: OAuth redirects, email links, cron, downloads.

## Common response: ActionState

```ts
{ status: "idle" | "success" | "error"; message?: string; fieldErrors?: Record<string, string[]>; at?: number }
```

Actions are POST requests to the page URL with a `Next-Action` header. Next.js rejects those whose `Origin` doesn't match the host, which is the CSRF defence. Their ids are an implementation detail, not a stable public API.

Every action that touches a person's data goes through `runAction()`: authenticate, validate with Zod, run, translate errors.

## Server actions

All need a session unless marked. Limits come from `src/lib/validation/schemas.ts`.

| Action | Input | On success |
|---|---|---|
| `signUp` (public) | email, password (10 to 72), project? | Redirect `/welcome`, or "check your email" |
| `signIn` (public) | email, password, next | Redirect to a same-site `next` |
| `signInWithGitHub` (public) | none | Redirect to GitHub |
| `requestPasswordReset` (public) | email | Same message whether or not the account exists |
| `setNewPassword` | password | Redirect `/today` |
| `signOut`, `deleteAccount` | confirm = "delete" | Redirect `/` |
| `startCommitment` | id, title, reason, definitionOfDone, targetDate, milestones[1..30], description?, problem?, nextStep?, ideaId? | Redirect `/today` |
| `onboardWithCommitment` | the above, displayName, timezone | Redirect `/today` |
| `onboardWithoutCommitment` | displayName, timezone | Redirect `/today` |
| `editCommitment` | id, title, description, problem, definitionOfDone, targetDate | State |
| `toggleMilestone(id, done)`, `removeMilestone(id)`, `reorderMilestones(commitmentId, ids)` | typed arguments | State |
| `addMilestone`, `renameMilestone` | title and id | State |
| `checkIn` | commitmentId and at least one of workedOn, accomplished, nextStep, blocker | State |
| `linkRepository` | id, repo (`owner/name`, URL, or empty to unlink) | State |
| `stayWithCommitment`, `sleepOnLeaving`, `resumeCommitment` | commitmentId | Redirect `/today` |
| `leaveCommitment` | commitmentId, outcome, reason, explanation?, reflection?, ideaId? | Redirect `/today` or `/commit?idea=` |
| `shipCommitment` | commitmentId, accomplished, learned?, deploymentUrl?, repositoryUrl?, releaseNotes? | Redirect `/shipped/{id}?new=1` |
| `captureIdea` | title, description? | State |
| `editIdea`, `setIdeaArchived`, `deleteIdea` | id and fields | State |
| `saveWeeklyReview` | meaningful, tempted, nextFocus, accomplished?, slowedBy? | State |
| `setVisibility` | id, isPublic, showDescription, showLinks | State |
| `saveSettings`, `setTheme`, `disconnectGitHub`, `sendFeedback` | see schemas | State |
| `draftMilestones` | title, definitionOfDone | `{ milestones }` or `{ error }` |

## Route handlers

| Method and path | Auth | Response |
|---|---|---|
| GET `/auth/callback?code&next` | One-time code | 307 to `next`, or `/login?error=link` |
| GET `/auth/confirm?token_hash&type&next` | One-time token | 307 |
| GET `/api/github/connect` | Session | 307 to GitHub, sets the state cookie |
| GET `/api/github/callback?code&state` | Session and matching state | 307 `/settings?github=connected\|failed\|cancelled\|unavailable` |
| GET `/api/export` | Session | 200 JSON attachment, 401, 500 |
| GET `/api/cron/weekly-review` | `Authorization: Bearer CRON_SECRET` | 200 `{ sent, failed }`, 401, 500 |
| GET `/api/unsubscribe?u&t` | Signed link | 200 confirmation page, 400 |
| POST `/api/unsubscribe?u&t` | Signed link | 200, 400, 500. Supports one-click unsubscribe |
| GET `/i/{code}` | None | 307 to `/`, remembers the inviter for 14 days |
| GET `/shipped/{id}/card` | Session, owner | 200 PNG, 401, 404 |
| GET `/s/{slug}` | None | 200 page, 404 when private or unknown |

JSON errors have the form `{ "error": { "code": string, "message"?: string } }`.

## Error codes

| Code | Meaning | Raised by |
|---|---|---|
| ONE01 | Already has an active commitment | `create_commitment`, `resume_commitment` |
| ONE02 | Not active any more | Transition functions, freeze trigger |
| ONE03 | Not found, or belongs to someone else | All functions |
| ONE04 | Milestones remain open | `ship_commitment` |
| ONE05 | Invalid input | Several |
| ONE06 | Not signed in | `require_user` |
| 23514 | A CHECK constraint failed | PostgreSQL |

"Not found" and "not yours" are the same answer on purpose, so ids can't be probed.

## Rate limits

| Action | Limit | Per |
|---|---|---|
| Sign up | 20 an hour | IP address |
| Log in | 50 per 15 minutes | IP address |
| Log in | 10 per 15 minutes | IP address and email |
| Password reset | 5 an hour | IP address |
| Feedback | 10 an hour | Account |
| AI drafts | 10 a day | Account |

Fixed windows, counted in Postgres. When exceeded, the action returns an error state. If the counter is unavailable, requests are allowed and Supabase Auth's own limits remain.

## Idempotency

| Operation | Mechanism |
|---|---|
| Create commitment | Id created with the form; a repeat returns the same row |
| Complete milestone | `coalesce(completed_at, now())` |
| Ship | Unique `commitment_id`; a repeat returns the same record |
| Resume | Already active is a no-op |
| Weekly email | Recipient claimed before sending |
| Leave | Not idempotent: a repeat gets ONE02, and nothing changes twice |
