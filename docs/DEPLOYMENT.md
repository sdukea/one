# Deployment

About 20 minutes. You need accounts at [supabase.com](https://supabase.com) and [vercel.com](https://vercel.com).

## 1. Database

1. Create a Supabase project. Save the database password in your password manager.
2. Log in and link. The project ref is in the dashboard URL.

```bash
npx supabase login
```

```bash
npx supabase link --project-ref YOUR_PROJECT_REF
```

3. Apply the migrations.

```bash
npx supabase db push --remote
```

Don't run `supabase config push`: `supabase/config.jsonc` holds local values.

## 2. Vercel

Import `sdukea/one` at [vercel.com/new](https://vercel.com/new). `vercel.json` sets the framework and runs functions in Stockholm (`arn1`), next to the database: change `regions` if your Supabase project is elsewhere. Before deploying, add these for Production:

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Your production URL, such as `https://one-xyz.vercel.app` |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase, Project Settings, Data API |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase, Project Settings, API Keys |
| `SUPABASE_SECRET_KEY` | Same page. Mark it sensitive |
| `APP_SECRET` | Output of the command below. Mark it sensitive and keep a copy |

```bash
openssl rand -base64 32
```

`NEXT_PUBLIC_` values are fixed at build time. Redeploy after changing one.

## 3. Auth settings in Supabase

1. **URL configuration:** Site URL is your production URL. Add `https://YOUR_DOMAIN/**` to redirect URLs.
2. **SMTP:** add a provider. Supabase's built-in sender is for testing: it is heavily limited and may only deliver to your own team.
3. **Email confirmation:** turn on after SMTP works. ONE handles both settings.
4. **Minimum password length:** 10.
5. **Rate limits:** raise sign-in and sign-up limits. Requests come from Vercel, so all visitors share a few addresses. ONE applies its own per-visitor limits.

The default email links return through `/auth/callback` and must be opened in the browser that asked for them. To support opening on another device, change the templates to:

```
{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery
{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/welcome
```

## 4. Optional integrations

**GitHub login.** Create an [OAuth app](https://github.com/settings/developers) with callback `https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback`. Enter its id and secret in Supabase, Auth, Providers. Set `NEXT_PUBLIC_GITHUB_LOGIN=true`.

**Repository picker.** Create a second OAuth app with callback `https://YOUR_DOMAIN/api/github/callback`. Set `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`.

**AI drafts.** Set `OPENAI_API_KEY`, and `OPENAI_MODEL` if the default isn't available to you.

**Weekly email.** Verify a domain in Resend. Set `RESEND_API_KEY`, `EMAIL_FROM` and `CRON_SECRET`. `vercel.json` schedules it for Fridays at 15:00 UTC.

## 5. Smoke test

- [ ] `/` loads, and ticking the sample’s milestones sharpens the picture behind it
- [ ] Sign up with a real address and receive the email
- [ ] Onboard, complete a milestone, reload: it is still complete
- [ ] Press `I` and save an idea
- [ ] Open `/leave`, continue, and choose to stay
- [ ] Ship, publish, open the public link in a private window, then unpublish: it is gone
- [ ] Log out, and `/today` asks you to log in
- [ ] Reset the password from the email
- [ ] `curl -i https://YOUR_DOMAIN/api/cron/weekly-review` answers 401
- [ ] Mark your account internal: see `docs/product/METRICS.md`

## Rolling back

Use Vercel's Instant Rollback for code. Migrations have no automatic rollback: write a new one that reverses the change. Keep each migration compatible with the version already running.
