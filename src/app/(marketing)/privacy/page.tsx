import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy" };

const PARTS = [
  { h: "What ONE stores", p: "Your email address, your display name and timezone, and what you write: projects, milestones, ideas, check-ins, reviews and reflections. If you connect GitHub, it also stores your username and an encrypted access token that can only read public information." },
  { h: "Who can see it", p: "You. Database rules stop one account from reading another’s data. If you publish a page for a shipped project, that page shows its name, your display name, the dates and the number of milestones, plus the description and links if you tick those boxes. You can unpublish at any time." },
  { h: "Who runs the servers", p: "ONE is designed to run on Vercel and Supabase, and data is stored with them. If you use the optional AI milestone draft, the project name and your definition of done are sent to OpenAI when you press the button, and never otherwise. Emails are sent through Resend." },
  { h: "Counting visits", p: "Public pages count one visit per visitor per day using a keyed hash that changes every day. There are no analytics cookies and no third-party scripts. Do Not Track and Global Privacy Control are respected. Product statistics are totals calculated from the database." },
  { h: "Cookies", p: "ONE uses cookies to keep you logged in, remember your theme, and carry an invitation or project name through sign-up." },
  { h: "Leaving", p: "Settings has a button to download everything as JSON and another to delete your account. Deleting removes your records from the live database immediately. Feedback you sent is kept without your account attached." },
];

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-8 sm:py-20">
      <h1 className="display text-3xl">Privacy</h1>
      <div className="mt-12 grid max-w-2xl gap-10">
        {PARTS.map((s) => (
          <section key={s.h} className="grid gap-2"><h2 className="text-lg font-semibold">{s.h}</h2><p className="text-muted">{s.p}</p></section>
        ))}
      </div>
    </main>
  );
}
