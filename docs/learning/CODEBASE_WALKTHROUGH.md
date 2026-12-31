# Codebase walkthrough

Read this with the editor open. Start with the five files marked ★; they carry most of the ideas.

## Map

```
supabase/migrations/   The rules. Schema, privileges, transitions
src/proxy.ts           Runs before every page
src/app/               Routes
src/actions/           Server entry points for writes
src/services/          Reads, and the GitHub token store
src/domain/            Pure rules. No I/O
src/lib/               Auth, database clients, validation, errors, integrations
src/components/        Interface
tests/                 unit, integration, e2e
```

## supabase/migrations

- `…_schema.sql` ★ Tables, constraints, indexes, triggers. Find `one_active_commitment_per_user`.
- `…_security.sql` ★ Read a `grant` and the `policy` under it as a pair: columns, then rows.
- `…_transitions.sql` ★ Read `lock_active_commitment`, then `ship_commitment`.

## Entry points

- `src/proxy.ts` refreshes the session and redirects. For `/`, `/s/…` and `/i/…` it only counts the visit.
- `src/app/layout.tsx` sets fonts and metadata.
- `src/app/(marketing)` public and static.
- `src/app/(auth)` login, sign-up, password reset.
- `src/app/(app)` everything behind login. Its `layout.tsx` calls `requireOnboarded()`.
- `src/app/welcome` onboarding, outside `(app)` because it has no navigation.
- `src/app/api`, `src/app/auth` route handlers.

Folders in parentheses group routes without changing the URL.

## Authentication

- `src/lib/auth/session.ts`: `getUser()`, `requireUser()`, `getProfile()`, `requireOnboarded()`. Each builds on the previous one. `cache()` makes repeat calls in a request free.
- `src/actions/auth.ts`: sign up, in and out, reset, delete.

## Database access

- `src/lib/db/server.ts` `getDb()`: acts as the signed-in person. Use this.
- `src/lib/db/admin.ts` `getAdminDb()`: bypasses RLS. Search for its callers; the list should stay short.
- `src/types/database.ts`: generated. Never edit by hand.

## Validation and errors

- `src/lib/validation/schemas.ts`: every Zod schema, plus `parseRepo()` and `safeNext()`.
- `src/lib/action.ts` ★ `runAction()` authenticates, validates, runs and translates. `unwrap()` throws the errors Supabase returns.

## Domain

- `progress.ts`: `getProgress()`, `checkShippable()`, `moveItem()`.
- `commitment.ts`: labels, leaving prompts, `getPace()`, `summariseHistory()`.
- `dates.ts`: calendar dates in a person's timezone.

## Interface

- `domain/artwork.ts`: draws a project’s picture from the moment it started. Pure, so the browser and the share images can’t disagree.
- `components/artwork/artwork.tsx`: puts that picture on a canvas and raises its hills when `focus` changes. Also moves it: see `motion`, `reactive` and `scrub`.
- `components/artwork/painter.ts`: the same drawing on the graphics card, one context shared by every picture. Must stay in step with `domain/artwork.ts`.
- `lib/client/motion.ts`: whether anything may move at all.
- `lib/png.ts`: the same picture as a PNG, for share images.
- `components/artwork/finish-track.tsx`: work against time on one bar.
- `components/artwork/week-chart.tsx`: milestones finished per week.
- `components/layout/active-commitment.tsx`: keeps the commitment in sight on every page. If it can't load, the page still does.
- `components/commitments/commitment-document.tsx`: the promise, written out as the form is filled in.
- `lib/client/shortcuts.ts`: single-key shortcuts, and the switch that turns them off.
- `components/ui/form.tsx` ★ `ActionForm` connects a form to an action. Its comment explains a React behaviour that would have deleted people's text.
- `components/commitments/milestone-list.tsx`: optimistic updates.
- `components/commitments/commitment-flow.tsx`: four steps, one form.
- `app/globals.css`: tokens. Components use names such as `bg-raised`, never hex values.

## State management

There is no state library. Data lives on the server; URL parameters hold search and filters; `useState` holds what is open; `useActionState` holds the last result; `useOptimistic` holds a guess until the server answers.

## External integrations

`lib/github/client.ts`, `lib/ai/suggest.ts`, `lib/email/weekly.ts`. All three use `fetch` with a timeout and return a value on failure. `features` in `lib/env.ts` says which are configured.

## Follow a click: completing a milestone

1. **Click.** The button in `MilestoneList` calls `run()`, which starts a transition.
2. **Guess.** `update({ type: "toggle", … })` goes through `apply()`. The box fills and a hill rises once the server confirms; the box doesn’t wait for the network.
3. **Request.** `toggleMilestone(id, true)` in `src/actions/commitments.ts` runs on the server. The browser sent a POST.
4. **Authenticate.** `proxy.ts` has refreshed the cookie. `runAction()` calls `getUser()`, which verifies the token.
5. **Validate.** Zod checks that `id` is a UUID and `done` a boolean. TypeScript can't: the caller could be anyone.
6. **Authorise.** `db.rpc("set_milestone_done")` carries the person's token. The function finds the milestone `where id = … and user_id = auth.uid()`. Someone else's gives `ONE03`.
7. **Lock.** `lock_active_commitment()` takes `FOR UPDATE` on the project. If it is being shipped right now, this waits, then fails with `ONE02`.
8. **Write.** `completed_at = coalesce(completed_at, now())`. The trigger `require_active_commitment` checks again.
9. **Refresh.** `revalidatePath("/", "layout")`. Next.js returns the new page in the same response.
10. **Settle.** React replaces the guess with real data. On error, the guess disappears and the message shows.

## Follow a harder one: two tabs create a project

`tests/e2e/boundaries.spec.ts`, "a second tab cannot create a second commitment". Both tabs rendered while no project was active, so both forms are honest. The second insert hits the index. `create_commitment()` catches `unique_violation`, reads the constraint name and raises `ONE01`. `toFailure()` turns that into a sentence, and `ActionForm` keeps what was typed.

## Follow a read: Today

`today/page.tsx` → `getActiveCommitment()` → `from("commitments").select("*, milestones(*)").eq("status", "active")`. There is no user id in that query. RLS adds it.

## Tests

- `tests/unit`: no network, under a second.
- `tests/integration`: real accounts and tokens. `helpers.ts` makes them; `env.ts` refuses to run against anything but localhost.
- `tests/e2e`: a browser against the production build. `accessibility.spec.ts` runs axe on every page in both themes.
