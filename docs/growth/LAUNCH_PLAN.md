# Launch plan

## Who first

**Developers with several unfinished side projects who are annoyed about it.** They recognise the problem in one sentence. Indie hackers and students with a portfolio to build come next. Teams are not the audience: they have managers.

## Positioning

- **For** developers who start more than they finish
- **ONE is** a commitment system
- **that** holds you to a single project until you ship it or decide, honestly, not to.
- **Unlike** task managers, which make room for more, ONE makes room for one.

**Value proposition:** finish something you would otherwise have abandoned.

## Before telling anyone

- [ ] Production smoke test passes
- [ ] Your own account is marked internal
- [ ] You have a real project in ONE. Make it ONE itself, and publish the page when it ships
- [ ] SMTP works with a real domain

## First 10 people

One at a time, over a week. Write to people you know who have an unfinished project you can name.

> You mentioned your parser a while ago. I built something for exactly that situation: one project, a definition of done, and it asks why before you quit. Would you put the parser in it for two weeks and tell me where it annoys you?

Watch three of them sign up, in person or on a call. Say nothing. Write down where they stop.

**Ask on day 3:** did you go back? What made you? **On day 14:** did it change what you did, or just record it?

**Continue if** at least 4 of 10 complete a milestone and 2 return in week two without a reminder. Otherwise talk to them again before launching anything.

## First 100

| Channel | Approach | Rule to respect |
|---|---|---|
| Hacker News | Show HN, on a weekday morning US time. Stay for the comments all day | No asking for votes. It must be usable without barriers |
| Reddit: r/SideProject, r/webdev, r/programming | A post about the idea, not the link. Read each community's rules first | Many limit self-promotion to set days or threads |
| Indie Hackers | A build story with real numbers, including bad ones | Contribute before posting |
| University societies and hackathons | "The week after": a session for finishing what the weekend started | Ask the organisers |
| Discord communities you already belong to | Mention it when unfinished projects come up | Never message members directly |
| GitHub | A good README. Link from your profile | No issues or pull requests as advertising |
| Product Hunt | Later, once there are real shipped pages to show | |

The strongest angle is hackathons. Thousands of projects are born every weekend and die by Tuesday.

## Launch copy

**Show HN: ONE – You can have a hundred ideas but only one active project**

> I start projects quickly and finish them rarely, so I built a tool with one opinion: you get a single active project.
>
> You write down why it matters and what "done" means. New ideas go into a vault with no priorities or dates. If you want to switch, it shows you what you wrote when you started and asks why you're leaving. You can always leave; it just makes you say it.
>
> The one-project rule is a partial unique index in Postgres, so it holds even if you open two tabs or call the API yourself. There are no streaks, and commits don't count as progress.
>
> Next.js and Supabase. Source: https://github.com/sdukea/one. I'd like to know whether the leaving screen feels helpful or annoying.

**Reddit**

> **I realised my problem wasn't productivity. It was that starting feels better than finishing.**
>
> A new project has no bugs. So whenever one got hard, I'd have a great idea for another. What helped was a rule: one active project, a written definition of done, and every new idea goes in a list I'm not allowed to act on. I turned the rule into a small free tool. Does anyone else do something like this?

**Short**

> Your next idea can wait. ONE lets you have a single active project until you ship it, or admit you won't.

**Email to a society**

> Subject: What happened to last term's hackathon projects?
>
> Most of them stopped the Monday after. I'd like to run one session where people choose a project they abandoned, write down what finished means and plan the last few steps. I made a free tool for it, but paper works too. Would your members want that?

Post in your own voice. Don't invent users, and say that you made it.

## Feedback

- In the product: "Send feedback" on every page. Read it in Supabase, table `feedback`, every day at first.
- Reply where you can. Quote only when `may_quote` is true.
- Keep three piles: broken, confusing, wanted. Fix in that order.

## Retention experiments

One at a time, two weeks each, with the measure written down first.

1. **Next step required.** Hypothesis: people who leave with a clear next step come back. Measure week-1 retention.
2. **Friday email.** Hypothesis: one useful email brings back people who drifted. Compare those who opted in, remembering they chose to.
3. **Smaller first milestone.** Suggest something finishable today. Measure activation within 24 hours.
4. **Pause reminder.** Ask after 30 days whether a paused project is really left. Measure resumed and closed.

With under 100 people, results will be noisy. Use them with conversations, not in place of them.

## Referral

- **Published pages** are the main loop: someone proud of finishing shares it, and the page asks the reader what they will finish.
- **Invitation links** are in Settings, attributed for 14 days. There is no reward, on purpose: a bounty would bring people who don't have the problem.

## What to watch

Run `npm run metrics` weekly. Activation first, then week-1 retention, then shipping. Ignore visits.
