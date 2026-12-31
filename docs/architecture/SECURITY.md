# Security

## Assumption

Anyone can take the public Supabase URL and publishable key from a network trace, sign up, and send any request to the database API with their own valid token. **Application code is for good messages. The database is the boundary.** The integration tests attack it in exactly that way.

## Authentication

- Supabase Auth hashes passwords, issues JWTs and rotates refresh tokens. ONE never stores a password.
- `getUser()` in `src/lib/auth/session.ts` verifies the token's signature with `getClaims()`. It never trusts unverified cookie contents.
- Session cookies are `httpOnly` (`src/lib/db/cookies.ts`). Supabase's helper leaves them readable by default, for browser clients ONE doesn't have.
- Password reset answers identically for known and unknown addresses. Sign-up does not: it says an account exists. That is an accepted enumeration risk, rate limited, because the alternative confuses real people.

## Authorisation: four layers

1. `proxy.ts` redirects signed-out visitors. Convenience only.
2. Pages and actions verify the session again.
3. **Grants** decide which columns exist for a role. Nobody can write `status`, `completed_at`, `reason` or `user_id`.
4. **RLS** decides which rows.

`tests/integration/isolation.test.ts` checks eight tables, nine functions and the write privileges with a second real account.

## SECURITY DEFINER functions

These bypass RLS, so a mistake here is the most dangerous kind in this codebase. Rules: identity from `auth.uid()` and never from an argument, every query filtered by it, `search_path = ''`, and execute revoked from everyone before being granted by name.

## Secrets

| Secret | Use | Exposure |
|---|---|---|
| `SUPABASE_SECRET_KEY` | Rate limits, GitHub tokens, weekly email, account deletion, visit counts | Server only; `server-only` makes a client import fail the build |
| `APP_SECRET` | Root key. HKDF derives separate keys for encryption, signing and hashing | Server only |
| `GITHUB_CLIENT_SECRET`, `OPENAI_API_KEY`, `RESEND_API_KEY`, `CRON_SECRET` | Integrations | Server only |

`.env*` is ignored by git except `.env.example`. Rotating `APP_SECRET` invalidates stored GitHub tokens and old unsubscribe links; people reconnect.

## OAuth

- GitHub connection requests **no scope**, so its token reads public data only. GitHub's classic scopes offer no read-only access to private repositories: `repo` includes write.
- A random `state` in an httpOnly cookie is compared in constant time.
- Tokens are sealed with AES-256-GCM. The user id is authenticated data, so a ciphertext copied to another row will not decrypt.

## Input and output

- Zod parses all input. CHECK constraints repeat the limits that matter.
- SQL injection: values travel as parameters. Idea search builds a PostgREST filter, so `likePattern()` replaces every character with meaning there.
- XSS: React escapes output and `dangerouslySetInnerHTML` is not used. Links must be http or https in Zod and in SQL, which blocks `javascript:`. The email template escapes HTML.
- Open redirects: `safeNext()` accepts same-site paths only.

## Threat model

| Threat | Mitigation |
|---|---|
| Reading another person's data | RLS, tested |
| Forging a shipped project | No grant on `status`; `ship_commitment()` checks milestones under lock |
| Two active projects through a race | Partial unique index, tested with 10 parallel requests |
| Password guessing | Limits by IP and account, 10 character minimum |
| CSRF | SameSite=Lax cookies, Origin check on actions, `form-action 'self'` |
| Clickjacking | `frame-ancestors 'none'` |
| Mail scanners unsubscribing people | GET asks, POST acts |
| Private details on a public page | `get_public_shipment()` returns named fields |
| Anonymous visitor tracking | Keyed hash including the date; DNT and GPC respected |
| Prompt injection in AI drafts | Output is schema-checked strings that the person edits. The model has no tools |

## Known limitations

1. **CSP allows inline scripts.** Next.js bootstraps with inline scripts, and a nonce would make every page dynamic. React escaping is the main XSS defence and CSP is a partial second one.
2. **No storage quota.** A signed-in person can insert unlimited ideas through the API. Row sizes are capped; counts are not.
3. **Direct API calls skip app-level limits.** They get Supabase's limits only.
4. **IP limits trust the proxy.** On Vercel the header can't be forged. On another host, make sure the proxy overwrites `x-real-ip`.
5. **Access tokens live until they expire**, an hour by default, even after logout elsewhere.
6. **No two-factor authentication, audit log or independent penetration test.**
7. **Unsubscribe links don't expire.** They can only turn one email off.

## Before launch

- Apply every migration, then run the smoke test in [DEPLOYMENT.md](../DEPLOYMENT.md).
- Turn on email confirmation and leaked password protection in Supabase, if your plan has it.
- Raise Supabase's per-IP auth limits. Requests arrive from Vercel's servers, so all users share a few addresses.
