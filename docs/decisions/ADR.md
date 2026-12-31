# Architecture decisions

## 1. Modular monolith

**Context.** One developer, one day, one product rule that matters.
**Problem.** How to divide the system.
**Alternatives.** Microservices; separate frontend and API.
**Decision.** One Next.js application with enforced internal layers.
**Rationale.** "One active commitment" touches commitments, milestones, ideas and shipping. In one database that is a transaction. Across services it is a distributed one.
**Trade-offs.** Everything deploys together, and boundaries depend on discipline plus one lint rule.
**Consequences.** `domain/` and `services/` could be extracted later. Nothing currently argues for it.

## 2. PostgreSQL

**Context.** Data is relational and the rules are about sets of rows.
**Problem.** Which store can make them true?
**Alternatives.** MongoDB, Firestore, SQLite.
**Decision.** PostgreSQL.
**Rationale.** Partial unique indexes, deferrable constraints, row locks, RLS and transactional DDL are all used here.
**Trade-offs.** One primary to scale vertically.
**Consequences.** The design depends on Postgres. Changing database would be a rewrite of the rules.

## 3. Supabase

**Context.** Auth and Postgres are needed today.
**Problem.** Build, assemble or adopt.
**Alternatives.** Neon with Auth.js; RDS with a custom server.
**Decision.** Supabase, used from the server only.
**Rationale.** Auth is wired to RLS, and the entire stack runs locally in Docker, so integration tests use the real thing.
**Trade-offs.** A public database API, so grants and RLS must be right. PostgREST can't span calls with a transaction. Some vendor coupling in auth.
**Consequences.** Multi-step writes are SQL functions. Schema and data are plain Postgres and portable.

## 4. Validation on the server, twice

**Context.** Browser code can be bypassed.
**Problem.** Where does validation belong?
**Alternatives.** Client only; server only; database only.
**Decision.** HTML attributes for instant hints, Zod in actions for messages, constraints in SQL for truth.
**Rationale.** Each has a different job. Only the last can't be skipped.
**Trade-offs.** Limits are written twice.
**Consequences.** If they drift, the database wins and the person sees a vaguer message.

## 5. The core rule is a partial unique index

**Context.** Two tabs, retries and double clicks happen.
**Problem.** Check-then-insert has a race between the check and the insert.
**Alternatives.** Application check; `SERIALIZABLE` transactions; advisory lock; `active_commitment_id` on profiles.
**Decision.** `create unique index … on commitments (user_id) where (status = 'active')`.
**Rationale.** It is declarative, holds against every client including the service role, and also serves the most frequent query.
**Trade-offs.** The error is low level and needs translating to `ONE01`.
**Consequences.** Ten parallel requests produce one row, verified by test.

## 6. State transitions are SQL functions

**Context.** Shipping reads milestones, writes a record, logs a reflection and changes status.
**Problem.** Supabase's client has no multi-statement transactions.
**Alternatives.** Direct Postgres connection with an ORM; sequential calls with compensation.
**Decision.** One `SECURITY DEFINER` function per transition, with column grants closing every other path.
**Rationale.** Atomic, one round trip, impossible to go around.
**Trade-offs.** Logic in PL/pgSQL is harder to refactor and debug. Definer functions bypass RLS and need care.
**Consequences.** Business rules live in two languages. `checkShippable()` in TypeScript only shapes the interface.

## 7. Supabase Auth with email and password first

**Context.** People must be able to join on day one with no OAuth app configured.
**Problem.** Which sign-in method.
**Alternatives.** Magic links only; GitHub only; own implementation.
**Decision.** Email and password, with GitHub shown when enabled.
**Rationale.** Magic links make every login depend on email delivery. GitHub only excludes people and needs setup. Own auth is unnecessary risk.
**Trade-offs.** Passwords exist, so reset and rate limits must too.
**Consequences.** Confirmation and reset emails need custom SMTP in production.

## 8. Server Components, server actions, no client data layer

**Context.** Pages are private, read once and changed by simple forms.
**Problem.** How the browser gets and changes data.
**Alternatives.** SPA with REST and a query cache; tRPC.
**Decision.** Read in Server Components, write with server actions, refresh with `revalidatePath`.
**Rationale.** No loading-state code, no cache to keep consistent, no Supabase code in the browser.
**Trade-offs.** Each change re-renders on the server. No offline support. A mobile app would need a real API.
**Consequences.** Client state is only what is on screen: open dialogs, form steps, optimistic milestones.

## 9. Own small components instead of the shadcn/ui registry

**Context.** The brief suggested shadcn/ui as a foundation.
**Problem.** The product needs a button, fields and one dialog.
**Alternatives.** Install shadcn components with Radix.
**Decision.** Follow the same approach (owned source, `cva` variants, Tailwind tokens) over native elements.
**Rationale.** Native `<dialog>` gives focus trapping, Escape and inertness. Native radios and selects are accessible. Fewer dependencies.
**Trade-offs.** A combobox or menu would be the moment to add Radix.
**Consequences.** `components/ui` is five small files.

## 10. Colour is earned

**Context.** Interfaces spread accent colour until it means nothing. The first version used one gold accent for finished work, but looked flat beside products people use every day.
**Problem.** How to make the product vivid and still make finishing feel different.
**Alternatives.** Keep gold only; stock illustrations; images people upload.
**Decision.** The interface is white, grey and ink. All colour comes from a picture generated for each project. It is a poster-like landscape: two hills on the day you commit, more ground with each milestone, and a sunrise only when the project ships.
**Rationale.** The picture is the progress, so it isn’t decoration. Drawing it from the start time needs no storage, no upload and no new column, and the public page already has that value.
**Trade-offs.** People can’t choose their picture. Drawing needs JavaScript; without it there is a plain gradient. Pictures are hidden from screen readers, so the same progress must always be written in words.
**Consequences.** Text sits only on the pale upper sky, never on the hills, which keeps contrast predictable. Changing `drawArtwork` changes the picture of every project people have already finished, so treat it as a stored format.
**Replaced on 31 December 2026.** The first version sharpened a pixelated picture. It read as a slow-loading image rather than progress, so growth replaced sharpening before anyone outside the project had signed up.
**Movement.** Pictures drift, and rise towards the pointer. A project’s own picture sways and returns to itself; only scenery that belongs to nobody, like the footer, flows past. Drawing happens on the graphics card, at half rate when only drifting, and stops off screen; without a graphics card the pictures are stills. It is off when the system asks for less motion, and every public page with moving scenery has a pause button (signed in, it is in Settings).

## 11. Metrics from facts

**Context.** The funnel must be honest.
**Problem.** Event tracking duplicates state and drifts from it.
**Alternatives.** PostHog, Vercel Analytics, a full events table.
**Decision.** Compute product metrics from domain tables. Record events only for anonymous visits.
**Trade-offs.** Deleted accounts disappear from history. Interactions that change nothing aren't measured.
**Consequences.** No tracking script and no consent banner for analytics cookies. Definitions are in `docs/product/METRICS.md`.
