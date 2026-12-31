# Scalability

Numbers here are reasoning, not load tests. The one measurement is the query plan in [DATABASE_DESIGN.md](DATABASE_DESIGN.md). Measure before acting on any of this.

## Shape of the load

A person has one active project, perhaps ten milestones and a few dozen ideas, and visits a few times a day. Reads are small and private. Nothing is shared between people except published pages, so there is no fan-out and no hot row.

Rough arithmetic: 100,000 registered people, 10% active daily, 5 page loads each, about 8 queries a page is 400,000 queries a day. That averages 5 a second. A generous 20x peak is about 100 a second of indexed lookups.

## 100 users

Change nothing. Watch Vercel logs and Supabase's dashboard. Use a paid Supabase plan for backups, and because free projects pause when idle.

## 1,000 users

- **Observability:** add Sentry. Logs already carry stable names such as `action_failed`.
- **Backups:** rehearse a restore.
- **Weekly email:** the cron handles 60 people a run, paced to about 40 seconds, with a 60 second limit. **This is the first thing that breaks.** Past 60 subscribers the rest are skipped that week. Run it hourly on Fridays, which is safe because recipients are claimed, or use Resend's batch endpoint.

## 10,000 users

- **Rate limits:** each check is a write to Postgres. Move to Redis (Upstash) if `rate_limits` shows up in `pg_stat_statements`.
- **Metrics:** `product_metrics()` scans whole tables. Schedule it nightly into a summary table.
- **Published pages:** cache them and invalidate from `setVisibility`. They are dynamic now so that unpublishing is instant.
- **Email:** move sends to a queue with retries.
- **Invalidation:** `revalidatePath("/", "layout")` is broad. It costs little because app pages are already dynamic.

## 100,000 users

- **Connections:** the app uses PostgREST over HTTP, which pools for us. Watch its pool size. Code that connects directly from serverless functions must use the transaction pooler.
- **Database:** scale vertically first. The working set is small.
- **Read replicas:** useful for metrics and published pages. Not for `/today`, where someone who just completed a milestone must see it.
- **Partitioning:** `analytics_events` by month if it grows. User tables don't need it.
- **Idea search:** `ILIKE '%…%'` scans one person's ideas, so it stays fast. Full-text search is a product decision.

## Horizontal scaling

The application is stateless: sessions are in cookies and shared state is in Postgres. Vercel adds instances freely. The database is the only part that scales vertically, and `user_id` on every row would make a clean shard key if that day came.

## Event processing

There is none, because each event has one consumer that runs in the same transaction. The first real case would be several reactions to shipping: email, webhook, feed. The step then is an outbox table written inside `ship_commitment()`, not a broker.

## Failure modes

| Failure | Effect today | Later |
|---|---|---|
| Supabase down | App pages show the error page; landing page stays up | Status page |
| GitHub down | Repository section shows a sentence | None needed |
| Vercel region down | Site down | Multi-region reads, only if justified |
| Bad migration | Possible outage | Expand and contract, rehearsed on staging |
