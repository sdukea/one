import { existsSync } from "node:fs";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
// These tests create and delete accounts. Never let them near a hosted project.
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(url)) {
  throw new Error("Integration tests only run against local Supabase. Run `npm run db:start && npm run env:local`.");
}
