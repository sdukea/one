# Interview preparation

Claims here match the code. If you change the code, change your answers. **An AI wrote the first version of this codebase, so never claim more than you understand.** Do the exercises in [ENGINEERING_GUIDE.md](ENGINEERING_GUIDE.md) first, and change something substantial yourself. Asked directly, say how it was built and talk about what you verified, changed and learned.

## 60 seconds

> ONE is for developers who start projects and don't finish them. You get one active project. You define what done means, new ideas go into a vault, and if you want to leave it shows you why you started.
>
> The interesting part is that the core rule is an invariant, so I put it in the database: a partial unique index allows one active commitment per user, whatever the client does. Shipping, pausing and leaving are Postgres functions that lock the project, check the rules and write everything in one transaction. Row Level Security isolates users, and I test that by attacking the API with a second real account.
>
> It's a modular monolith in Next.js and Supabase, because one rule across several tables is a transaction in one database and a distributed systems problem in two.

## Five minutes

1. **Problem** (30s). Starting is more fun than finishing. The product is one constraint.
2. **Shape** (60s). Browser → Next.js → PostgREST → Postgres. Draw it. Reads in Server Components, writes in server actions.
3. **The invariant** (90s). Draw the race between two requests. Show the partial unique index. Explain why a transaction alone doesn't fix it.
4. **Transitions** (60s). `ship_commitment`: lock, check, snapshot, reflect, update. What happens if a milestone is reopened at that moment.
5. **Isolation** (45s). Grants for columns, RLS for rows, tests from outside.
6. **What I'd change** (15s). Error monitoring, a queue for email, CSP nonces.

## System design, in depth

**Requirements.** One active project; progress from milestones; deliberate leaving; permanent shipping record. Correctness matters more than throughput, and isolation is essential.

**Estimate.** 100,000 users, 10% daily, 5 pages each, 8 queries a page: about 5 a second on average, 100 at peak. Data is a few kilobytes per person, so under a gigabyte at that size.

**Data.** Profiles, commitments, milestones, reflections, shipping records. Ownership repeated on child rows with a composite key.

**Writes.** Functions under row locks. Idempotent where a retry is likely.

**Reads.** Indexed by `user_id`. No cache for personal pages.

**Failure.** GitHub, OpenAI and Resend are optional and time out. Postgres isn't optional.

**Growth.** Email batches first, then metrics, then rate limits. Read replicas and queues only when measured.

---

# Questions

## Architecture

**1. Why a modular monolith and not microservices?**
The main rule spans commitments, milestones, ideas and shipping. In one database that is a transaction; across services it needs sagas and compensation. There is one developer and no part with a different scaling need.
*Follow-up: how do you keep it modular?* Layers with a lint rule: `domain/` can't import frameworks or I/O. The rest is discipline, and I'd say so.

**2. What would make you split it?**
Teams blocking each other, or one workload hurting others. Card rendering uses CPU and would go first.

**3. Why server actions and not a REST API?**
One client, deployed with the server. I get typed calls and a refreshed page in one round trip. A mobile client would justify an API, and it could use the same SQL functions.

**4. Why Supabase? What are the trade-offs?**
Auth tied into RLS, and a stack that runs locally so tests use the real thing. The costs: the database API is public, so grants and policies must be right; the client has no multi-statement transactions; auth is partly locked in. Schema and data are plain Postgres.
*Follow-up: how would you leave?* Dump and restore the data. Replace `auth.uid()` with a setting my server sets per transaction, and move users to another provider, password hashes included if it accepts them.

**5. Why put business logic in SQL?**
Only transitions, because they need atomicity and locks, and because clients can reach the database directly. Wording, pacing and formatting are in TypeScript. The cost is a second language that's harder to debug.

**6. Which decision are you least sure about?**
Definer functions. They give atomicity and closed paths, but bypass RLS. With a direct connection I could run transactions in TypeScript and keep RLS on, in exchange for managing connections.

## Database

**7. How do you guarantee one active commitment per user?**
`create unique index one_active_commitment_per_user on commitments (user_id) where (status = 'active')`. Only active rows are in the index, so history is unlimited and a second active row can't exist.

**8. Why is that better than checking first?**
Between check and insert, another request can insert. The index checks and inserts atomically, and it covers scripts, consoles and old versions too.

**9. How does PostgreSQL enforce a unique index under concurrency?**
The second insert finds the first's uncommitted entry and waits. If the first commits, the second fails with 23505. If it rolls back, the second continues.

**10. Why repeat `user_id` on milestones?**
RLS then needs one comparison and no join. The composite foreign key `(commitment_id, user_id)` stops the copies disagreeing.

**11. Why is the position constraint deferrable?**
Swapping 1 and 2 passes through a moment with two 2s. Deferring moves the check to commit.
*Follow-up: alternatives?* Fractional positions update one row but run out of precision. With at most 30 rows, renumbering is simpler.

**12. Why does `shipping_records` duplicate the title?**
It's a historical fact. If the project were renamed later, the record should still say what shipped.

**13. How do you know your index is used?**
`explain analyze` as the real role with RLS on, with 50,000 rows. The active project query used the partial index in 0.014 ms, although it never mentions `user_id`.

**14. Why did Postgres sort the history query when an ordered index existed?**
Ten rows. A bitmap scan and a tiny sort was cheaper than walking the index. I'd worry if it did that with thousands.

**15. How does PostgreSQL provide consistency?**
Constraints checked at statement end or commit, atomic transactions, MVCC snapshots so readers don't see partial work, and a write-ahead log for crashes. It keeps the rules I declared. It can't know about ones I didn't.

**16. How would you change the schema without downtime?**
Expand and contract: add, write both, backfill in batches, switch reads, drop later. Constraints go in as `NOT VALID` and are validated afterwards. This project's migrations are applied by hand; I haven't needed that yet.

## Concurrency

**17. Two requests create commitments at the same moment. What happens?**
Both insert. One waits on the index, then fails. `create_commitment` catches the violation, reads the constraint name and raises `ONE01`. The person sees "You already have an active project". The test fires ten at once.

**18. Would wrapping check and insert in a transaction fix it?**
Not at READ COMMITTED, or REPEATABLE READ: neither sees the other's uncommitted insert, and nothing conflicts. SERIALIZABLE would abort one, and then I'd need retries.

**19. Someone reopens a milestone while shipping. Who wins?**
Whoever locks first. Shipping takes `FOR UPDATE` on the project; so does `set_milestone_done`. If shipping wins, reopening gets `ONE02`. If reopening wins, shipping sees an open milestone and gets `ONE04`. Never a shipped project with open work.

**20. Could this deadlock?**
Every function locks the commitment before milestones, so there is no cycle between them. Operations only contend within one person's project.

**21. Pessimistic or optimistic?**
Pessimistic for transitions, which last milliseconds. Editing details is last write wins today. I'd add a version column if two tabs became a real complaint.

**22. How do you test concurrency?**
Many simultaneous calls against real Postgres, asserting the invariant and that losers leave nothing behind. It isn't proof; the constraint is.

**23. How would you make transitions idempotent?**
Creation uses an id made with the form. Shipping has a unique `commitment_id` and returns the existing record. Completing uses `coalesce`. Leaving returns `ONE02` on repeat, which is safe but not transparent.
*Follow-up: what if two different users send the same id?* The primary key rejects the second, and the ownership check means it can't adopt the row. There's a test.

## API

**24. How do you report errors?**
Stable codes from SQL, translated once in `toFailure()`. Callers act on codes; people read sentences.

**25. Why does someone else's project say "not found"?**
"Forbidden" confirms it exists.

**26. Why does unsubscribe need a POST?**
Mail scanners follow links. GET shows a button. POST acts, and also serves one-click unsubscribe in mail clients.

**27. How would you version this API?**
Server actions aren't a public contract and deploy with the client. SQL functions are the closest thing: add optional parameters, or a new function, and remove the old one a release later.

## Security

**28. How do you stop one user reading another's data?**
RLS on every table, keyed on the verified token. A forgotten filter in my code returns only your rows. A second real account tries eight tables and nine functions in tests.

**29. Can a user mark an unfinished project as shipped by calling Supabase directly?**
No. `authenticated` has no UPDATE grant on `status` and no INSERT on `shipping_records`. The only way is `ship_commitment`, which counts milestones under lock.

**30. What does the secret key do, and what if it leaks?**
It bypasses RLS: full access. It is used for rate limits, GitHub tokens, email, visit counts and account deletion. `server-only` breaks the build if a client imports it. If it leaked I'd rotate it first and investigate second.

**31. How are GitHub tokens protected?**
AES-256-GCM with a key derived from a secret outside the database. The user id is authenticated data, so moving a ciphertext to another row fails. Nobody has a grant on the column. The token has no scopes, so it reads public data only.

**32. Where could XSS get in?**
React escapes text. The gaps are link targets, restricted to http and https twice, and the hand-built email, which is escaped and tested. My CSP allows inline scripts, so it isn't a strong second line, and I'd say that first.

**33. How do you handle CSRF?**
SameSite cookies, an Origin check on actions, no state changes on GET, and a `state` parameter in OAuth.

**34. What is the weakest part of your security?**
Definer functions need care each time. There's no storage quota per account. CSP allows inline scripts. All three are written down in SECURITY.md.

## Scale and reliability

**35. How would you scale the database?**
Measure, fix queries, use a bigger machine, then replicas for metrics and public pages. Not for `/today`, which needs your own latest write. `user_id` would be the shard key, a very long way off.

**36. What are the bottlenecks?**
In order: weekly email at 60 per run; metrics that scan tables; rate limits writing on every attempt. Page queries come much later.

**37. How would you do distributed rate limiting?**
It already is distributed: all instances share one Postgres counter, updated by an atomic upsert. Next step is Redis with a Lua token bucket, for speed and smoother limits. At several regions I'd accept approximate counts per region.

**38. What if GitHub is down?**
Four seconds, one retry on network or 5xx errors, then a sentence. It sits in Suspense, so the page has already appeared.
*Follow-up: why one retry?* Someone is waiting. More would delay the answer and add load to a struggling service. A background job could back off for longer.

**39. How would you evolve this to 100,000 users?**
Error tracking and a restore drill first. Queue the email. Summarise metrics nightly. Cache published pages. Move rate limits to Redis if they show in statistics. The architecture stays.

**40. What happens if the server dies halfway through shipping?**
Either the transaction committed or it didn't. If it did and the response was lost, trying again returns the same record.

**41. Why is email at most once?**
A repeated reminder is worse than a missing one. Recipients are claimed before sending. For receipts I'd choose at least once with deduplication.

## Frontend

**42. Why Server Components?**
Data is private and read once. Rendering next to the database removes loading states, client caching and a lot of JavaScript.

**43. How do optimistic updates work here?**
`useOptimistic` applies a pure function to the server's data while an action runs. When it ends, React shows the real data. Success looks seamless, and failure rolls back by itself.

**44. Tell me about a frontend bug you met.**
React resets uncontrolled forms after an action, even a failed one, so a wrong date would erase a paragraph. `ActionForm` dispatches from `onSubmit` in a transition instead, and keeps `action` set so it still submits before JavaScript loads.

**45. How did you handle accessibility?**
Native elements first: `<dialog>`, radios, `<details>`. Labels and errors tied to fields. State is never colour alone. axe runs on every page in both themes. That finds perhaps a third to a half of problems, and I haven't tested with screen reader users.

**46. Why no state library?**
Little client state exists. Server data in a client store would be a second copy to keep right.

## Trade-offs and judgement

**47. What did you leave out on purpose?**
A second active project, streaks, priorities for ideas, commits as progress. Each would weaken the one opinion the product has.

**48. What is technical debt, honestly?**
No error monitoring, no retry for failed emails, limits written twice, no check that generated types match the schema.

**49. How do you know the product works?**
I don't yet. Activation is a completed milestone and retention excludes just opening the app. The first real evidence would be ten people, two weeks and conversations.

**50. If you started again?**
I'd consider a direct Postgres connection, for transactions in TypeScript with RLS still on. I'd keep the index, the column grants and the tests from outside.

## Questions that catch people

- *"You said REPEATABLE READ doesn't help. Why not?"* It stops changes to rows you read. Here the problem is a row that doesn't exist yet, and two inserts don't conflict without a constraint.
- *"RLS is on, so why grants too?"* RLS can't restrict columns.
- *"Is your visitor hash anonymous?"* Pseudonymous within a day. Someone with the key and an address could test a guess. It can't be linked across days without the same work.
- *"Does encryption protect users if you're compromised?"* Not if the server is. It covers a leaked database or backup.
- *"0.014 ms: is that your latency?"* No. That is the database's own time for one query. The network and rendering dominate, and I haven't measured production.
