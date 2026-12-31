# System design

ONE is a Next.js application backed by Supabase (PostgreSQL and Auth). One deployable, one database, no queues, no cache servers.

## 1. Product requirements

ONE exists to change what happens between "this got hard" and "I started something else". That needs four things: a single active project, a definition of done, somewhere to put new ideas, and a deliberate moment before leaving.

## 2. Functional requirements

| Requirement | Where it lives |
|---|---|
| At most one active commitment per person | Index `one_active_commitment_per_user` |
| Progress comes only from completed milestones | `src/domain/progress.ts`, `set_milestone_done()` |
| Capture an idea in seconds, from any page | `src/components/ideas/capture.tsx` |
| Reflect before leaving; always be able to leave | `src/app/(app)/leave`, `leave_commitment()` |
| Ship only when every milestone is done | `ship_commitment()` |
| Permanent record of what shipped | Table `shipping_records` |
| Share only by explicit choice | `is_public`, `get_public_shipment()` |

## 3. Non-functional requirements

- **Correctness over throughput.** Rules hold under concurrent requests from any client.
- **Isolation.** A bug in application code must not expose another person's data.
- **Graceful absence.** GitHub, OpenAI and Resend are optional. With none configured, the product is complete.
- **Low operating cost.** One person must be able to run it.
- **Accessibility.** WCAG 2.2 AA rules that axe can detect, checked in CI in both themes and at two sizes.

## 4. High-level architecture

```mermaid
flowchart LR
  B[Browser] -->|HTML, server actions| P[proxy.ts<br/>session refresh, redirects]
  P --> N[Next.js on Vercel<br/>pages, actions, route handlers]
  N -->|person's JWT| R[PostgREST]
  N -->|email, password, OAuth code| A[Supabase Auth]
  N -->|secret key, few uses| R
  R --> D[(PostgreSQL<br/>RLS, constraints, functions)]
  A --> D
  N -. optional .-> G[GitHub API]
  N -. optional .-> O[OpenAI API]
  C[Vercel Cron] -. optional .-> N
  N -. optional .-> E[Resend]
```

The browser never talks to Supabase from our code. It could: the project URL and publishable key are public by design. The database is therefore built as if hostile clients call it directly.

## 5. Component architecture

```mermaid
flowchart TD
  UI[app/ and components/<br/>rendering and interaction] --> ACT[actions/<br/>server entry points]
  UI --> SVC[services/<br/>queries]
  ACT --> LIB[lib/<br/>auth, validation, errors, integrations]
  ACT --> SVC
  SVC --> DB[(SQL functions and tables)]
  UI --> DOM[domain/<br/>pure rules, no I/O]
  LIB --> DOM
```

`src/domain` may not import React, Next, Supabase or any other layer. ESLint enforces this (`eslint.config.mjs`).

## 6. Request lifecycle

A page load of `/today`:

1. `src/proxy.ts` verifies the JWT, refreshes it if expired, and redirects signed-out visitors to `/login?next=/today`.
2. `src/app/(app)/layout.tsx` calls `requireOnboarded()`, which verifies again.
3. `today/page.tsx` loads the commitment, then activity, ideas, week and shipments in parallel.
4. PostgREST runs each query as role `authenticated` with the person's id in `auth.uid()`. RLS filters rows.
5. React streams HTML. Only interactive parts hydrate.

## 7. Data flow of a write

```mermaid
sequenceDiagram
  participant U as Browser
  participant A as toggleMilestone()
  participant V as runAction()
  participant F as set_milestone_done()
  U->>U: optimistic update (useOptimistic)
  U->>A: POST (server action)
  A->>V: schema, input, callback
  V->>V: verify JWT, parse with Zod
  V->>F: rpc with the person's JWT
  F->>F: auth.uid(), lock commitment, update
  F-->>V: ok, or error code ONE01 to ONE06
  V-->>A: ActionState
  A->>A: revalidatePath
  A-->>U: state and fresh page in one response
```

## 8. Authentication architecture

Supabase Auth stores passwords and issues short-lived JWTs with refresh tokens. `@supabase/ssr` keeps both in cookies. `getClaims()` verifies the token's signature; it does not trust the cookie's contents. Email links return through `/auth/callback` (PKCE code) or `/auth/confirm` (token hash).

## 9. Database architecture

See [DATABASE_DESIGN.md](DATABASE_DESIGN.md). In short: grants decide which columns can be written, RLS decides which rows, constraints decide which values, and functions own every state transition.

## 10. Transaction boundaries

Every multi-row change is one SQL function, and a PostgREST RPC runs in one transaction. Creating a commitment inserts the project, its milestones and the idea promotion together or not at all.

One flow crosses transactions: onboarding creates the commitment, then marks the profile onboarded. If the second step fails, a retry submits the same commitment id, `create_commitment()` returns the existing row, and the flow completes.

## 11. Error handling

- **Expected failures are values.** `runAction()` returns an `ActionState`. GitHub calls return `{ ok: false, error }`.
- **Database errors have codes.** SQL raises `ONE01` to `ONE06`; `toFailure()` in `src/lib/action.ts` maps them to sentences.
- **Unknown errors are logged** with a code and shown as "That didn't save. Nothing was changed."
- **Render failures** reach `src/app/(app)/error.tsx`, which offers a retry.

## 12. Integration architecture

| Integration | When absent or failing |
|---|---|
| GitHub login | Button is not rendered |
| GitHub connection | Any public repository can be linked by URL |
| GitHub API | 4 second timeout, one retry on network or 5xx errors, streamed inside `Suspense` |
| OpenAI | "Draft some with AI" is not rendered; a failure leaves typed milestones alone |
| Resend | The email setting is not rendered; cron returns without sending |

## 13. Security architecture

See [SECURITY.md](SECURITY.md).

## 14. Scalability

See [SCALABILITY.md](SCALABILITY.md). Every per-person query is an index lookup on `user_id`, so cost follows a person's data and not the size of the table.

## 15. Performance

- The landing page is static and contains no client component of its own. Its scroll animation is CSS.
- Pages read data on the server, with parallel queries where they don't depend on each other.
- Repository data streams in after the page.
- Fonts are self-hosted by `next/font`.

## 16. Deployment

```mermaid
flowchart LR
  PR[Pull request] --> CI[GitHub Actions<br/>types, lint, unit, integration, e2e]
  CI --> M[main] --> V[Vercel build] --> L[Production]
  MIG[supabase db push --remote] --> DB[(Hosted Supabase)]
```

Migrations are applied by hand before the deploy that needs them. See [DEPLOYMENT.md](../DEPLOYMENT.md).

## Why this architecture

The hard part of ONE is keeping a few rules true, not serving many requests. That favours one database that can enforce them and one application that is easy to change.

**Rejected:** microservices (the central rule would span services), a separate API server (a second deployable with one consumer), an ORM (it would hide the partial index, column grants and row locks the design relies on), and browser-side Supabase calls (validation and error messages would move to the client).
