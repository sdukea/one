# Metrics

Run `npm run metrics` against the database in `.env.local`. The query is `product_metrics()` in `supabase/migrations`.

**Exclude yourself first:** `npm run metrics -- --internal you@example.com`. Internal accounts are left out of everything except landing visits.

| Metric | Definition |
|---|---|
| Landing visits | Distinct keyed hashes of day, IP address and browser on `/`, summed over days. One person on three days counts three times. Known bots, DNT and GPC are excluded |
| Sign-ups | Accounts that still exist |
| Onboarded | Finished onboarding, with or without a project |
| Made a commitment | Ever created one |
| **Activated** | At least one milestone currently complete. A definition of done is required to have milestones, so this covers "signed up, committed, finished something" |
| Active in 7 days | Completed a milestone, checked in, saved an idea, reviewed a week or shipped. **Opening the app doesn't count** |
| Week-1 retention | Of accounts at least 14 days old, those active between day 7 and day 14 |
| Day-30 retention | Of accounts at least 37 days old, those active between day 30 and day 37 |
| Commitments shipped, left | Share of all commitments |
| Thought about leaving, stayed | Times somebody opened the decision and chose to stay |

The number that matters is commitments shipped by people who once considered leaving them.

**Caveats.** Reopening a milestone removes its completion. Deleted accounts vanish from every number. Before a few dozen people, read the feedback instead of the percentages.
