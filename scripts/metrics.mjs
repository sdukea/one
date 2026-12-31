// Prints the product funnel. Definitions: docs/product/METRICS.md
//   npm run metrics
//   npm run metrics -- --internal you@example.com   (exclude an account from now on)
import { createClient } from "@supabase/supabase-js";

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const fail = (error) => {
  console.error(error.message);
  process.exit(1);
};

const flag = process.argv.indexOf("--internal");
if (flag > -1) {
  const email = process.argv[flag + 1]?.toLowerCase();
  let match;
  for (let page = 1; email && !match; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) fail(error);
    match = data.users.find((u) => u.email === email);
    if (data.users.length < 1000) break;
  }
  if (!match) fail(new Error("No account has that email."));
  const { error } = await db.from("profiles").update({ is_internal: true }).eq("id", match.id);
  if (error) fail(error);
  console.log("That account no longer counts towards metrics.");
}

const { data: m, error } = await db.rpc("product_metrics");
if (error) fail(error);
const of = (part, whole) => (whole ? `${part} of ${whole} (${Math.round((100 * part) / whole)}%)` : "not enough data yet");
console.table({
  "Landing visits (daily unique, summed)": m.landing_daily_visitors_total,
  "Sign-ups": m.signups,
  Onboarded: of(m.onboarded, m.signups),
  "Made a commitment": of(m.committed, m.signups),
  "Saved an idea": of(m.captured_idea, m.signups),
  "Activated (first milestone done)": of(m.activated, m.signups),
  "Active in the last 7 days": m.weekly_active,
  "Week-1 retention": of(m.week1_retained, m.week1_eligible),
  "Day-30 retention": of(m.day30_retained, m.day30_eligible),
  "Commitments shipped": of(m.shipped, m.commitments),
  "Commitments left": of(m.abandoned, m.commitments),
  "Thought about leaving, stayed": m.reconsidered_and_stayed,
});
