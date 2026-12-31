# Final handoff

31 December 2026.

**Status: complete and tested locally and in CI. Not deployed.** The Vercel login on this machine has expired and there is no Supabase login. Both need you in a browser. [DEPLOYMENT.md](DEPLOYMENT.md) has the steps, about 20 minutes.

## A. What was built

| Area | State |
|---|---|
| Landing page, privacy page | Done |
| Email and password accounts, reset, deletion, data export | Done |
| Onboarding, or starting with ideas only | Done |
| Commitments: one active, definition of done, milestones, next step, check-ins | Done |
| Idea vault: capture with `I`, search, categories, archive, promote | Done |
| Leaving: reason, reflection, stay, sleep on it, pause, abandon, resume | Done |
| Shipping, history, image card, public page by consent | Done |
| Weekly review | Done |
| Invitations, feedback, product metrics | Done |
| Public repository by URL, with recent commits | Done, checked against live GitHub |
| GitHub login and repository picker | Built, **never run against real GitHub OAuth** |
| AI milestone drafts | Built, **never run against real OpenAI** |
| Weekly email | Built, tested with **Resend stubbed** |
| Sentry | Not built |

## B. Architecture

A modular monolith: Next.js 16 on Vercel, Supabase for Postgres and Auth. Reads happen in Server Components, writes in server actions, and every state change is one SQL function. See [SYSTEM_DESIGN.md](architecture/SYSTEM_DESIGN.md) and [ADR.md](decisions/ADR.md).

## C. Database

Thirteen tables. The core rule is a partial unique index. Grants limit columns, RLS limits rows, composite foreign keys keep ownership consistent. See [DATABASE_DESIGN.md](architecture/DATABASE_DESIGN.md).

## D. Techniques worth knowing

Partial unique indexes; row locks and lock order; idempotency by client-visible ids; RLS with column grants; definer functions and their risks; discriminated unions; Server Components and optimistic updates; authenticated encryption; graceful degradation.

## E. Tests

Run on the final code:

| Suite | Result |
|---|---|
| TypeScript strict, ESLint | No errors |
| Unit | 55 passed |
| Integration, real Postgres | 46 passed |
| End to end, production build, desktop and phone | 19 passed |
| axe, every main page, both themes | No violations detected |
| `npm audit` | 0 known vulnerabilities |

**Not tested:** production, load, Safari, Firefox, screen readers, real OAuth, real email delivery.

## F. Deployment

- **Production URL:** none yet.
- **Repository:** https://github.com/sdukea/one, branch `build/first-release`, pull request 1.
- **You need to:** merge the pull request, create a Supabase project, apply migrations, import to Vercel, set five variables, set up SMTP.
- **Required variables:** `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `APP_SECRET`.

## G. Known limitations

1. Nobody has used it. Whether the leaving screen helps is a guess.
2. No error monitoring. Add it before a public launch.
3. Weekly email stops at 60 recipients a run and doesn't retry.
4. No storage quota per account.
5. CSP allows inline scripts.
6. Two tabs editing the same details overwrite each other.
7. ESLint 9 is marked unsupported by npm.

More in [TRADEOFFS.md](architecture/TRADEOFFS.md) and [SECURITY.md](architecture/SECURITY.md).

## H. Your learning roadmap

| When | Do | You can then explain |
|---|---|---|
| Day 1 | Run it. Follow "completing a milestone" in [CODEBASE_WALKTHROUGH.md](learning/CODEBASE_WALKTHROUGH.md) with breakpoints | The request lifecycle |
| Days 2 to 3 | Guide topics 15 to 17, 20, 22. Drop the index and watch the test fail | Races, locks, idempotency |
| Days 4 to 5 | Topics 13, 14, 25. Delete a policy and see what breaks | Authentication and isolation |
| Days 6 to 7 | Topics 19, 21, 23. Run `explain analyze` yourself | Indexes and plans |
| Week 2 | Topics 1 to 11. Add the `audience` field from topic 11 without help | A full vertical slice |
| Week 3 | Topics 26 to 32. Draw the system from memory | System design |
| Week 4 | Topics 33 to 37, then all 50 questions aloud | Defending it |

If you do one thing: add a feature that needs a migration, a function, a policy and a test. That makes the project yours.

## I. Interview defence

Lead with the race condition, not the feature list.

> The product has one rule: one active project. The obvious implementation has a race, so I made the rule a partial unique index and tested it with ten simultaneous requests. That set the pattern: anything that must be true lives in the database, and anything that must be pleasant lives in TypeScript.

Then offer the weaknesses before being asked: definer functions bypass RLS, CSP is partial, there's no monitoring. Be open that AI helped to build it, and be ready to change it live.

## J. Next five improvements

1. **Error monitoring.** You can't fix what you don't hear about.
2. **A prompt for a new next step when a milestone is completed.** The old step often belongs to the finished one, and the next step is what brings people back.
3. **Save onboarding drafts.** A reload currently loses four screens of thought.
4. **A "stuck" path.** When somebody says they're stuck, offer to split the current milestone there. It is the reason ONE can do most about.
5. **Email queue with retries,** once the Friday email shows that it brings people back.
