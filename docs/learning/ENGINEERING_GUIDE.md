# Engineering guide

Each topic: the idea from first principles, where ONE uses it, why, what else was possible, how it goes wrong, an interview question with an answer, and an exercise. Do the exercises. Reading alone won't hold up in an interview.

**Most valuable for interviews:** 13 to 17, 19 to 22, 25, 30.

---

# Part 1: Programming

## 1. The TypeScript type system

**Idea.** A type is a set of allowed values. The compiler proves that code never uses a value outside its set. Types disappear at runtime.

**In ONE.** `tsconfig.json` sets `strict` and `noUncheckedIndexedAccess`, so `array[0]` is `T | undefined`. In `src/domain/progress.ts`:

```ts
export type ShipCheck =
  | { eligible: true }
  | { eligible: false; reason: "no_milestones" | "milestones_remaining" | "not_active"; remaining: number };
```

You can't read `remaining` until you have checked `eligible`. The compiler narrows the type for you.

**Why.** Impossible states can't be written down. **Alternative:** `{ eligible: boolean; reason?: string }` allows "eligible, with a reason", which means nothing.

**Mistakes.** `as` to silence an error. Trusting types on data from a network.

**Question.** Why validate input at runtime if you have TypeScript?
**Answer.** Types are erased. A server action receives whatever bytes the client sent, so `toggleMilestone(id: string)` can be called with an object. Zod checks at runtime and gives the compiler a type it can trust from there on.

**Exercise.** Add an `overdue` flag to `ShipCheck` that exists only when not eligible. Let the compiler find every place to update.

## 2. Interfaces and type aliases

**Idea.** Both name a shape. Interfaces can be extended and merged. Aliases can name anything, including unions.

**In ONE.** `interface MilestoneLike` describes the four fields the domain needs. `type Commitment = Tables<"commitments">` names a generated type.

**Why.** `MilestoneLike` means domain code doesn't know the database row exists, and tests can pass small objects. **Alternative:** import the row type everywhere and couple everything to the schema.

**Mistakes.** Describing the same shape twice when it could be derived.

**Question.** When must you use an alias?
**Answer.** For unions, tuples and mapped types. `ShipCheck` can't be an interface.

**Exercise.** Remove `title` from `MilestoneLike`. Explain each error.

## 3. Generics

**Idea.** A type parameter keeps the connection between input and output types.

**In ONE.** `getProgress<M extends MilestoneLike>(milestones: readonly M[]): Progress<M>`. Pass full rows, and `current` is a full row.

`runAction<S extends z.ZodType>` infers the callback's input from the schema, so they can't disagree.

**Alternative.** Return `MilestoneLike`, losing the caller's extra fields.

**Mistakes.** A type parameter used only once does nothing.

**Question.** What does `extends` do here?
**Answer.** It sets a minimum. The function may use those fields, and callers may pass anything that has at least them.

**Exercise.** Write `groupBy<T, K extends string>(items: T[], key: (t: T) => K)` and use it to group reflections by kind.

## 4. Promises and async/await

**Idea.** A promise is a value that will arrive later. `await` pauses the function, not the thread. Two awaits in a row take the sum of their times; `Promise.all` takes the longest.

**In ONE.** `today/page.tsx` awaits the commitment first because the others need its id, then loads four things with `Promise.all`.

**Why not `allSettled`?** If the core data fails, the error page is right. For GitHub, where failure is acceptable, the client returns a value instead of rejecting.

**Mistakes.** Awaiting in a loop when items are independent. Starting a promise and never handling its rejection.

**Question.** When is a sequential loop correct?
**Answer.** When order or rate matters. The weekly cron sends in pairs with a pause, because Resend limits request rates.

**Exercise.** Time `/today` with the four queries in sequence, then in parallel.

## 5. Error handling

**Idea.** Separate failures you expect from ones you don't. Expected failures belong in the return type. Unexpected ones should be loud to you and calm to the person.

**In ONE.** Three styles, chosen on purpose:
- GitHub returns `{ ok: false, error: "rate_limited" }`.
- SQL raises codes and `toFailure()` maps them to sentences.
- Unknown errors are logged, and the person reads "That didn't save. Nothing was changed."

`unwrap()` exists because Supabase returns errors instead of throwing. Forgetting to check one means silent data loss.

**Mistakes.** Empty `catch`. Showing raw database messages. Catching the exception that `redirect()` throws, which is why redirects come after `runAction()`.

**Question.** How do you decide whether to retry?
**Answer.** Only if it could succeed next time and repeating is safe. The GitHub client retries network errors and 5xx once. A 404 won't improve. Writes are safe to retry only when idempotent.

**Exercise.** Make `getRepository` wait 200ms with jitter before retrying. Update the test.

## 6. Pure functions and immutability

**Idea.** A pure function depends only on its arguments and changes nothing. You can test it without setup and reason about it alone.

**In ONE.** All of `src/domain`. `getProgress` sorts a copy, because `sort` mutates in place. `getPace` takes `today` as an argument and never reads the clock, so its tests always pass.

React depends on immutability: `apply()` in `milestone-list.tsx` returns new objects so React can see a change by comparing references.

**Mistakes.** `new Date()` deep inside logic. Mutating state and wondering why nothing re-renders.

**Question.** Isn't copying wasteful?
**Answer.** For 30 milestones it can't be measured, and it removes a class of bugs. For a large hot loop I'd mutate locally, inside a function that is pure from outside.

**Exercise.** Remove the spread in `getProgress`. Which test fails, and why?

## 7. Modules and the direction of dependencies

**Idea.** Code that changes for different reasons should live apart. Dependencies should point towards what is stable.

**In ONE.** Interface → actions and services → lib → domain. ESLint fails if `domain/` imports React or Supabase.

There are almost no classes. Object orientation's useful parts, encapsulation and hiding, come from modules: `crypto.ts` never exports `keyFor`.

**Alternative.** A repository class for each table. It would forward calls and add nothing yet.

**Mistakes.** Abstracting before the second use. A `utils` folder where everything ends up.

**Question.** How would you add a second database?
**Answer.** Services are the only place that builds queries, so they'd change. I wouldn't add an interface now for a move I don't expect.

**Exercise.** Draw the imports of `today/page.tsx` two levels deep. Do any arrows point the wrong way?

## 8. React rendering

**Idea.** A component is a function from data to a description of UI. When state changes, React calls it again, compares descriptions and updates only what differs. Keys tell it which list items are the same.

**In ONE.** Milestone rows are keyed by id, not index. After a reorder, React moves the elements, so focus and animation follow the right row.

**Mistakes.** Index keys on lists that reorder. Copying props into state. Using an effect to compute something you could compute while rendering.

**Question.** When is `useEffect` right?
**Answer.** For synchronising with something outside React. `Dialog` uses one to call `showModal()`, and `CaptureIdea` uses one for a window key listener, with cleanup.

**Exercise.** Use the index as key in `MilestoneList` and reorder. Describe what you see.

## 9. State management

**Idea.** Every piece of state should have one owner. Most "client state" is a copy of server state, and copies go stale.

**In ONE.** Server data stays on the server. The URL holds search. `useState` holds what is open. `useOptimistic` holds a temporary guess that React discards when real data arrives, so rollback is automatic.

**Alternative.** Redux or a query cache. Both would mean keeping a second copy correct.

**Question.** What happens if an optimistic update fails?
**Answer.** The transition ends without the change being in the real data, so React shows the original again. `run()` puts the error message beside the list.

**Exercise.** Make `toggleMilestone` always return an error. Watch the segment go back.

## 10. Server and Client Components

**Idea.** Server Components run on the server and send HTML. Client Components also send their code, so they can respond to events. `"use client"` marks the boundary, and everything imported from there goes to the browser.

**In ONE.** `project/page.tsx` is a Server Component that queries the database. It passes plain data to `MilestoneList`, a Client Component. `import "server-only"` in `lib/db/admin.ts` makes a mistaken client import fail the build.

**Mistakes.** `"use client"` at the top of a page. Passing a full database row to a client component when it contains something private: props are visible in the page source.

**Question.** What can cross the boundary?
**Answer.** Serialisable values and server actions. Not ordinary functions, because code can't be sent as data.

**Exercise.** Find every `"use client"` file and give the reason each needs it.

## 11. Input validation

**Idea.** Parse, don't just check. Turn untrusted input into a trusted type once, at the edge.

**In ONE.** `commitmentSchema` trims, drops blank milestones, checks dates and returns typed data. The database repeats the vital limits.

**Why both?** Zod gives a helpful message per field. A constraint can't be bypassed by calling the API directly.

**Mistakes.** Blocklists. Validating only in the browser. Deciding a URL is safe without checking its scheme: `javascript:alert(1)` is a valid URL.

**Question.** A limit exists in two places. What if they differ?
**Answer.** The stricter one wins. If that's the database, the person sees a vague message, which is annoying and not dangerous. I'd generate one from the other if it happened often.

**Exercise.** Add an optional `audience` field to commitments: migration, function argument, schema, form, test.

---

# Part 2: Backend

## 12. HTTP, REST and the request lifecycle

**Idea.** A request has a method, path, headers and body. GET must be safe: it changes nothing. PUT and DELETE are idempotent. POST promises neither.

**In ONE.** `/api/unsubscribe` uses GET to ask and POST to act. Mail scanners open every link in an email, and a GET that unsubscribes would act on their behalf.

Server actions are POSTs. PostgREST is a REST interface over tables: filters in the query string, verbs mapped to SQL.

**Why not REST for our own interface?** One client, deployed together. Actions give typed calls and refresh the page in one round trip. A mobile app would change that.

**Mistakes.** State changes behind GET. Answering 200 with an error inside.

**Question.** 401 or 403?
**Answer.** 401 means I don't know who you are; 403 means I do and the answer is no. ONE often says 404 for someone else's record, so ids can't be probed.

**Exercise.** Design a REST API for milestones. Which method completes one, and is it idempotent?

## 13. Authentication and sessions

**Idea.** HTTP forgets you between requests, so each must carry proof. A session id is looked up on the server. A JWT carries signed claims that can be checked without a lookup.

**In ONE.** Supabase issues a short-lived JWT and a refresh token, in cookies. `proxy.ts` refreshes. `getUser()` verifies the signature.

**Trade-off.** JWTs are fast to check and hard to revoke. Until one expires, it works, even after logging out elsewhere.

**Mistakes.** Decoding a JWT and trusting it without verifying. Relying on middleware as the only check.

**Question.** Why check again in the page if the proxy already did?
**Answer.** The proxy matches paths by pattern, and a server action could be reachable from a path it doesn't cover. The check costs almost nothing, and RLS backs it up.

**Exercise.** Paste your own access token into a JWT decoder running locally. Which claims does RLS use?

## 14. Authorisation

**Idea.** Authentication says who; authorisation says what. The common failure is checking the first and forgetting the second: "logged in" is not "allowed to see invoice 42".

**In ONE.** Two questions, answered separately in `security.sql`. Grants: may this role write this column at all? Policies: may this person touch this row?

```sql
grant update (title, description, problem, …) on public.commitments to authenticated;
create policy "edit own active commitment" on public.commitments for update to authenticated
  using (user_id = (select auth.uid()) and status = 'active') …
```

`status` isn't in the grant, so no policy mistake could let someone mark a project shipped.

**Mistakes.** Hiding a button and calling it security. Taking a user id from the request.

**Question.** How do you test it?
**Answer.** With a second real account. `isolation.test.ts` signs in as Mallory and tries every table and function against Ada's data, using the public API and not our own code.

**Exercise.** Delete one policy locally, reset, run the integration tests, and read which fail.

## 15. Transactions

**Idea.** Several changes that succeed or fail together, and that others see all at once.

**In ONE.** Shipping reads milestones, inserts a record, logs a reflection and changes status. If the last step failed alone, you'd have a shipped record for an active project. As one function, a failure undoes everything.

**Alternative.** Four API calls from the server, with code to undo partial work. That code would have bugs too.

**Mistakes.** Calling a slow external API inside a transaction, which holds locks while waiting. Believing two `await`s in a row are atomic.

**Question.** Where does a transaction not help?
**Answer.** Across systems. The weekly email can't be sent atomically with a database write. ONE claims the recipient first, so a crash skips one email and never sends two.

**Exercise.** Add `raise exception 'boom'` before the final update in `ship_commitment`. Confirm no record remains.

## 16. Concurrency and race conditions

**Idea.** If two operations interleave, a decision can be out of date by the time it is used.

```
Request A: is anything active? no
Request B: is anything active? no
Request A: insert
Request B: insert        ← two active projects
```

**In ONE.** Two different tools:
- **Creation** uses the unique index. There is no row to lock yet, so the insert itself must be the check.
- **Shipping while reopening a milestone** uses locks. `ship_commitment` takes `FOR UPDATE`; the milestone trigger takes `FOR SHARE`. One waits for the other, then sees the truth.

**Mistakes.** Adding a transaction and assuming that fixes it. At READ COMMITTED, both requests above can run in transactions and still both insert.

**Question.** How do you test a race?
**Answer.** Run many attempts at once and assert the invariant, not the winner. The test fires ten creations and expects one success, nine `ONE01`, one row and no orphan milestones. It can't prove absence, so the constraint is the real argument.

**Exercise.** Drop the index locally and run that test. How many rows do you get?

## 17. Idempotency

**Idea.** Networks lose responses. The client can't tell "failed" from "succeeded, but I didn't hear". If repeating is harmless, it can simply try again.

**In ONE.** The page generates the commitment's id. A retry sends the same id and `create_commitment()` returns the existing row. Completing a milestone twice keeps the first time. Shipping twice returns the same record.

**Alternative.** A table of idempotency keys with stored responses, as payment APIs do. Useful when the operation doesn't create a row that can carry the key.

**Mistakes.** Generating the key inside the retry. Checking for the key without a unique constraint, which is a race again.

**Question.** Is `leave_commitment` idempotent?
**Answer.** Not in its response: the second call gets `ONE02`. Its effect is, since nothing changes twice. I could look up the last reflection and return success if I needed blind retries.

**Exercise.** Make `add_milestone` idempotent with a client-generated id.

## 18. API design and error propagation

**Idea.** Callers need three things: what to send, what they get, and what can go wrong in a form code can act on.

**In ONE.** Codes such as `ONE04` are stable; sentences can change. Each layer translates: SQL code → `ActionState` → text beside a field.

**Mistakes.** Making callers match on message text. Leaking internals. Different error shapes per endpoint.

**Question.** Why custom SQLSTATE codes?
**Answer.** They travel unchanged through PostgREST and the client to `toFailure()`. `P0001`, the default for raised exceptions, wouldn't tell "already active" from "not found".

**Exercise.** Add `ONE07` for a new rule and follow it to the screen.

---

# Part 3: Databases

## 19. Relational modelling and normalisation

**Idea.** Store each fact once, and connect facts with keys. Normalising removes contradictions. Denormalising trades that safety for speed or simplicity.

**In ONE.** Milestones are a table, not a JSON array on the commitment, because they are ordered, completed and counted individually.

Two deliberate exceptions. `milestones.user_id` repeats what the parent knows, so RLS needs no join; a composite foreign key keeps the copies equal. `shipping_records` copies the title, because a record of what happened shouldn't change later.

**Mistakes.** JSON for anything you filter by. Denormalising with nothing to keep the copies in step.

**Question.** When is JSON right?
**Answer.** When it is written and read whole. `weekly_reviews.stats` is a snapshot nobody queries inside.

**Exercise.** Sketch what changes if a milestone can have sub-tasks. Then argue against building it.

## 20. Constraints

**Idea.** A rule the database refuses to break, whatever the code does.

**In ONE.** `one_active_commitment_per_user`; `ended_iff_not_active` ties two columns together; `leaving_needs_reason` makes a reason compulsory only when leaving; `milestone_position_unique` is deferrable, so a swap can pass through a duplicate.

**Why not only application code?** Applications have bugs, scripts, consoles and several versions running during a deploy. The constraint sees them all.

**Mistakes.** Forgetting that a CHECK passes when its result is NULL. Adding a constraint to a big table without `NOT VALID` first.

**Question.** Why is the partial index better than a boolean `is_active` with a unique constraint?
**Answer.** `unique (user_id, is_active)` would also allow only one inactive row. The partial index applies only where `status = 'active'`, so history is unlimited.

**Exercise.** Add a constraint that `target_date` is not before `started_at`. What about time zones?

## 21. Indexes and query planning

**Idea.** An index is a sorted copy of some columns pointing to rows. Lookups go from reading everything to a few steps down a tree. Each one costs space and slows writes.

**In ONE.** `(user_id, started_at desc)` finds one person's rows already in order. Column order matters: equality first, then the sort.

`explain analyze` on 50,174 rows showed an index scan at 0.014 ms. On the history query Postgres chose a bitmap scan and a small sort over the ordered index. With ten rows that was cheaper. The planner works from statistics, not from what you intended.

**Mistakes.** Indexing every column. Testing plans on an empty table. Forgetting foreign keys: Postgres doesn't index them for you, and deleting a parent then scans the child.

**Question.** Why might Postgres ignore your index?
**Answer.** Too many matching rows, stale statistics, a function wrapped around the column, a leading wildcard, or a small table.

**Exercise.** Load data as in the build and run `explain analyze` on the idea search. Why is `ILIKE '%x%'` acceptable here?

## 22. ACID, isolation and locking

**Idea.** Isolation levels decide what one transaction sees of another. **READ COMMITTED**, the default, gives each statement a fresh view. **REPEATABLE READ** gives the transaction one view. **SERIALIZABLE** behaves as if transactions ran one by one, and aborts some to achieve it.

**Pessimistic** control locks first. **Optimistic** control proceeds and checks at the end, often with a version column.

**In ONE.** READ COMMITTED with pessimistic row locks. `select … for update` waits for the other transaction, then re-reads the row, so the status check that follows is current.

**Why.** Conflicts involve one person's own requests, so waits are short and rare. Optimistic control would need retry code in every caller.

**Mistakes.** Locking rows in different orders in different places, which deadlocks. ONE always locks the commitment first.

**Question.** Where would you use optimistic control?
**Answer.** For editing text for minutes, where holding a lock is unthinkable. Two tabs editing the same details in ONE overwrite each other today; a version column would catch that.

**Exercise.** Open two `psql` sessions. Lock a commitment in one and call `ship_commitment` in the other. Watch it wait.

## 23. SQL and joins

**Idea.** You describe the result and the database chooses how. An inner join keeps matches. A left join keeps every left row.

**In ONE.** `claim_weekly_emails()` left joins the active commitment, because someone with none should still get an email. `product_metrics()` uses `count(*) filter (where …)` and `exists`.

`select("*, milestones(*)")` in the client becomes one query with nested JSON, so there is no N+1.

**Mistakes.** Putting a left join's condition in `where`, which turns it into an inner join. ONE puts `k.status = 'active'` in `on`.

**Question.** What is N+1?
**Answer.** One query for a list, then one for each item. History would need 101 round trips for 100 projects. It uses one.

**Exercise.** Write a query for the average days to ship, per person, excluding internal accounts.

## 24. Migrations

**Idea.** The schema is code: versioned, ordered, applied once, the same everywhere.

**In ONE.** Three files, applied to an empty database locally and in CI on every run.

**Changing a live system.** Old and new code run together during a deploy. Expand, move, contract: add the new column, write both, backfill, read the new one, and drop the old one in a later release.

**Mistakes.** Editing a migration that has already run. Renaming a column in one step.

**Question.** How would you make `next_step` required?
**Answer.** Backfill empty values from the first milestone, deploy code that always sets it, add the constraint as `NOT VALID`, then validate it, so writes aren't blocked for the scan.

**Exercise.** Write that migration.

## 25. Row Level Security

**Idea.** The database adds a condition to every query, depending on who is asking.

**In ONE.** PostgREST sets the role and the JWT claims for each request, and `auth.uid()` reads them. `today` asks for active commitments with no user filter, and gets only yours.

`(select auth.uid())` is evaluated once per statement. Without the `select`, it may run for every row.

**Mistakes.** Enabling RLS and forgetting that table owners and `SECURITY DEFINER` functions bypass it. Views, which run as their owner unless told otherwise. Expecting an error: a blocked update succeeds with zero rows, which is why `editCommitment` asks for the row back with `.single()`.

**Question.** What is the biggest weakness of this design?
**Answer.** The definer functions. RLS isn't protecting them, so each must filter by `auth.uid()` itself. I keep them few, revoke execute by default, and attack them in tests.

**Exercise.** Write a definer function that leaks data, then the test that catches it.

---

# Part 4: System design

## 26. Monoliths and service boundaries

**Idea.** Splitting a system buys independent deployment and scaling. It costs network failures, distributed data and operational work.

**In ONE.** One application, layers inside. The central rule needs one transaction over several tables.

**When to split.** When teams block each other, or one part has a truly different load. Image rendering is the only candidate here.

**Mistakes.** Splitting by noun: a milestones service and a commitments service would call each other for everything.

**Question.** Isn't a monolith harder to scale?
**Answer.** This one is stateless, so more instances can run at once. The database is the limit, and splitting the application wouldn't change that.

**Exercise.** Name what you'd need if commitments and shipping were separate services and a call between them timed out.

## 27. Scaling and bottlenecks

**Idea.** A system is as fast as its tightest point. Find it by measuring. Vertical scaling is a bigger machine; horizontal is more machines, which needs shared state to live elsewhere.

**In ONE.** Sessions are in cookies, so the application scales horizontally. Postgres scales vertically, then with replicas. The first real limit isn't either: it is 60 emails per cron run.

**Mistakes.** Adding a cache before looking at a query plan. Estimating with total users and not requests per second.

**Question.** 100,000 users. What breaks?
**Answer.** I'd do the arithmetic first: about 5 queries a second on average, perhaps 100 at peak. Indexed lookups handle that. Email broke long before, then metrics that scan whole tables, then rate limits writing on each attempt.

**Exercise.** Load test `/today` locally. What saturates first?

## 28. Caching and consistency

**Idea.** Keep an answer to avoid computing it again. The hard part is knowing when it is wrong.

**In ONE.** Three choices:
- The landing page is static: the same for everyone.
- GitHub answers are cached for ten minutes. Slightly old is fine, and anonymous calls are limited to 60 an hour.
- Personal pages aren't cached at all. Someone who completes a milestone must see it.

**Mistakes.** Caching a personal page in a shared cache. No plan for invalidation.

**Question.** Published pages get popular. What now?
**Answer.** Cache by slug with a tag, and invalidate from `setVisibility`. Unpublishing is a privacy action, so invalidation has to be reliable; I'd also keep the lifetime short in case it fails.

**Exercise.** Implement that, with a test that unpublishing takes effect at once.

## 29. Rate limiting

**Idea.** Bound how often something can happen. Fixed windows are simple and allow a burst across the boundary. Sliding windows and token buckets are smoother and need more state.

**In ONE.** `check_rate_limit()` is one atomic upsert that returns the new count. A separate read and write would be a race.

**Why Postgres?** It is already there, and serverless instances share no memory. **Alternative:** Redis, faster and one more thing to run.

**Mistakes.** Counting in memory across many instances. Trusting `X-Forwarded-For` when clients can set it. Limiting only by account, which lets an attacker lock someone out; ONE's account limit includes the address.

**Question.** Fail open or closed?
**Answer.** Open for login here, since Supabase has its own limits behind it and an outage shouldn't lock everyone out. For something costly with no second limit, closed.

**Exercise.** Replace the fixed window with a sliding window approximated from two adjacent ones.

## 30. Reliability, retries and fault tolerance

**Idea.** Everything you depend on will fail. Decide in advance what happens: time out, retry, degrade, or stop.

**In ONE.** GitHub gets 4 seconds and one retry, streams in after the page, and becomes a sentence if it fails. The project itself never waits. Supabase failing is different: there is nothing useful to show, so there's an honest error page.

**Mistakes.** No timeout. Retries at several layers, which multiply. Retrying without jitter, so everyone comes back at once.

**Question.** Availability or consistency?
**Answer.** For commitments, consistency: refusing a write beats two active projects. For GitHub information, availability: old or missing is fine. It is a choice per feature.

**Exercise.** Point the GitHub client at an address that never answers. Does the rest of `/project` appear at once?

## 31. Background work and events

**Idea.** Work the person doesn't wait for runs elsewhere. Queues add retries and buffering, and mean things can happen twice or late.

**In ONE.** One cron job. It claims recipients with `for update skip locked`, so parallel runs never take the same person. Visit counting uses `waitUntil`, which finishes after the response has gone.

There are no events, because each would have one consumer in the same transaction.

**Mistakes.** Publishing an event after commit, and losing it in a crash. The fix is an outbox: write the event in the same transaction and deliver it later.

**Question.** At least once or at most once?
**Answer.** The email is at most once: claimed, then sent. A missed reminder is better than two. For a receipt I'd choose at least once with a deduplication key.

**Exercise.** Add an outbox table for "project shipped" and a worker that reads it with `skip locked`.

## 32. Observability

**Idea.** Logs say what happened, metrics how often, traces where time went. You need to be able to ask questions you didn't plan for.

**In ONE.** Honestly thin. Errors are logged under stable names (`action_failed`, `signup_failed`) with codes and no personal data. Product metrics come from SQL. No traces, no alerts.

**Mistakes.** Logging tokens or emails. Alerts nobody acts on.

**Question.** What would you add first?
**Answer.** Error tracking with releases, so I hear about failures before people write in. Then an alert on failed sign-ups, because that is where a silent break costs most.

**Exercise.** Add Sentry and check that nothing typed by a person reaches it.

---

# Part 5: Security

## 33. OAuth

**Idea.** Let an application act for you without giving it your password. You approve at the provider, it redirects back with a one-time code, and the server exchanges the code and its own secret for a token.

**In ONE.** `/api/github/connect` sets a random `state` cookie. The callback compares it, exchanges the code, encrypts the token and stores it where even its owner can't read it.

**Why `state`?** Without it, an attacker could make your browser finish *their* login and attach their GitHub to your account.

**Mistakes.** Asking for more scope than needed. ONE asks for none, because GitHub's `repo` scope includes write access. Tokens in localStorage or logs.

**Question.** Why a code, and not the token in the redirect?
**Answer.** URLs leak through history, logs and referrers. A code is single use and worthless without the client secret.

**Exercise.** Draw the flow, then remove the state check on paper and write out the attack.

## 34. Injection: SQL and XSS

**Idea.** Both happen when data is read as code. The answer is to keep them apart, not to clean the data.

**In ONE.** SQL values are parameters. PL/pgSQL functions contain no dynamic SQL. The one string that is built is the idea search filter, where `likePattern()` neutralises characters PostgREST would interpret.

React escapes text. What it doesn't stop is `<a href="javascript:…">`, so URLs must be http or https in Zod and in SQL. The email is built by hand and escapes by hand.

**Mistakes.** Escaping on input. The same text is safe in one place and dangerous in another, so escape at output.

**Question.** How does CSP help?
**Answer.** It limits what injected script could do. Ours allows inline scripts, so it stops external scripts and exfiltration by fetch more than it stops injection. A nonce would fix that at the cost of static pages.

**Exercise.** Save an idea called `<img src=x onerror=alert(1)>`. Look at the HTML in the browser.

## 35. CSRF

**Idea.** Browsers attach cookies automatically, so another site can cause a request that looks like yours.

**In ONE.** Cookies are `SameSite=Lax`, which leaves them off cross-site POSTs. Next.js checks `Origin` against the host for server actions. Nothing important changes on GET.

**Mistakes.** Believing CORS prevents this. CORS controls reading a response; the request has already run.

**Question.** Why aren't bearer-token APIs vulnerable?
**Answer.** The browser doesn't add an Authorization header by itself. PostgREST is safe from CSRF for that reason.

**Exercise.** Write a page on another port that posts to ONE. What stops it?

## 36. Secrets and encryption

**Idea.** A secret in a browser isn't one. Keep secrets on the server, use each for one job, and plan how to change them.

**In ONE.** `APP_SECRET` is a root. HKDF derives separate keys for tokens, unsubscribe links and visitor hashes. AES-256-GCM encrypts and detects changes, and the user id is bound in, so ciphertexts can't be swapped between rows.

**Mistakes.** Reusing a GCM nonce, which breaks it completely; ONE uses a random one each time. `NEXT_PUBLIC_` on a secret. Comparing secrets with `===`.

**Question.** The database leaks but the server doesn't. What does the attacker have?
**Answer.** Everything people wrote, since that is readable text. Not GitHub tokens, whose key is elsewhere, and not passwords, which are hashed. To reduce it I'd look at encrypting reflections, and lose the ability to query them.

**Exercise.** Add key versions so `APP_SECRET` can change without breaking stored tokens.

## 37. Threat modelling

**Idea.** Ask four questions: what are we building, what can go wrong, what will we do, did it work?

**In ONE.** The key assumption is that attackers talk to the database directly with a valid account. That single sentence led to column grants, transition functions and tests that skip our own server.

**Mistakes.** Listing exotic attacks and missing "logged-in user changes the id".

**Question.** What worries you most about ONE?
**Answer.** Definer functions, because they bypass RLS. Next, unlimited rows from a signed-in person. The first is tested. The second is a documented gap.

**Exercise.** Add one feature to the threat model: teams. What breaks?
