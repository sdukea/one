# Technical concepts

Plain definitions of ideas used in ONE, with one place to see each.

| Concept | Meaning | See |
|---|---|---|
| ACID | Transactions are all-or-nothing, keep rules true, don't see each other's half-done work, and survive a crash | `ship_commitment()` |
| Advisory lock | A lock on a number you choose, not a row. Considered and not used | ADR 5 |
| AES-GCM | Encryption that also detects tampering | `encryptToken()` |
| Associated data (AAD) | Unencrypted context that must match for decryption to work. Here, the user id | `encryptToken()` |
| Authentication | Establishing who you are | `getUser()` |
| Authorisation | Deciding what you may do | `security.sql` |
| Cascade | Deleting a parent row deletes its children | Foreign keys in `schema.sql` |
| CHECK constraint | A condition every row must satisfy | `entry_not_empty` |
| Composite foreign key | A reference made of several columns together | `milestones` |
| Content Security Policy | A header listing what a page may load and run | `next.config.ts` |
| CSRF | Another site making your browser send a request with your cookies | SECURITY.md |
| Deferrable constraint | One that can wait until commit to be checked | `milestone_position_unique` |
| Denormalisation | Storing a fact twice on purpose | `milestones.user_id` |
| Discriminated union | A type whose variants are told apart by one field | `ShipCheck`, `GitHubResult` |
| Exclusive and shared locks | `FOR UPDATE` blocks both kinds; `FOR SHARE` allows other shares | `require_active_commitment()` |
| Fail open, fail closed | Whether a broken check allows or denies | `allow()` fails open |
| Fixed window | Counting requests per clock interval | `check_rate_limit()` |
| Generic | A type or function with a type parameter | `getProgress<M>()` |
| Grant | Permission for a role to use a table, column or function | `security.sql` |
| HKDF | Deriving several independent keys from one secret | `keyFor()` |
| HMAC | A keyed hash: only a key holder can make or check it | `signUnsubscribe()` |
| Hydration | React attaching behaviour to HTML from the server | Client components |
| Idempotency | Doing it twice has the effect of doing it once | `create_commitment()` |
| InitPlan | A subquery Postgres evaluates once per statement | DATABASE_DESIGN.md |
| Invariant | Something that must always be true | One active commitment |
| JWT | A signed statement about who you are. Readable by anyone, forgeable by no one without the key | `getClaims()` |
| Join | Combining rows from tables | `claim_weekly_emails()` uses `left join` |
| Migration | A versioned change to the schema | `supabase/migrations` |
| Open redirect | Your site sending people wherever a link says | `safeNext()` |
| Optimistic UI | Showing the expected result before the server confirms | `MilestoneList` |
| Partial index | An index over only the rows matching a condition | `one_active_commitment_per_user` |
| PKCE | Proof that whoever finishes a login started it | `/auth/callback` |
| PostgREST | A server that turns HTTP requests into SQL as the caller's role | Every `db.from()` |
| Progressive enhancement | Working at a basic level before scripts load | `action={dispatch}` in `ActionForm` |
| Pure function | Output depends only on input, and nothing else changes | `src/domain` |
| Race condition | The result depends on timing | `commitments.test.ts` |
| RLS | Row filters the database adds to every query | `security.sql` |
| RPC | Calling a function over the network | `db.rpc()` |
| SECURITY DEFINER | A function that runs with its owner's rights | `transitions.sql` |
| Server action | A server function a form can call | `src/actions` |
| Server Component | A React component that runs only on the server and sends no code | `today/page.tsx` |
| SKIP LOCKED | Take rows nobody else has locked, without waiting | `claim_weekly_emails()` |
| Snapshot | A copy kept as it was | `shipping_records` |
| Streaming, Suspense | Sending a page in pieces as they become ready | `repository.tsx` |
| TOCTOU | A check becoming stale before it is used | ADR 5 |
| Type narrowing | TypeScript learning a more precise type from a check | `if (!result.ok)` |
| XSS | Someone's text running as script in another person's page | SECURITY.md |
