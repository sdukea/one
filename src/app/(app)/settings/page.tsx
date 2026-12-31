import type { Metadata } from "next";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { saveSettings } from "@/actions/account";
import { deleteAccount, signOut } from "@/actions/auth";
import { disconnectGitHub } from "@/actions/github";
import { ThemeToggle } from "@/components/settings/theme-toggle";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { ActionForm, CheckField, SelectField, SubmitButton, TextField } from "@/components/ui/form";
import { plural } from "@/domain/dates";
import { getUser, requireOnboarded } from "@/lib/auth/session";
import { getDb } from "@/lib/db/server";
import { env, features } from "@/lib/env";
import { getGitHubConnection } from "@/services/github";

export const metadata: Metadata = { title: "Settings" };

const GITHUB_RESULT: Record<string, string> = {
  connected: "GitHub is connected.",
  cancelled: "GitHub wasn’t connected.",
  failed: "GitHub didn’t complete the connection. Try again.",
  unavailable: "GitHub connection isn’t set up on this server.",
};

export default async function SettingsPage({ searchParams }: PageProps<"/settings">) {
  const [profile, user, db, params, jar] = await Promise.all([requireOnboarded(), getUser(), getDb(), searchParams, cookies()]);
  const [github, { count: invited }] = await Promise.all([
    getGitHubConnection(db), db.from("invitations").select("*", { count: "exact", head: true }),
  ]);
  const zones = [...new Set(["UTC", profile.timezone, ...Intl.supportedValuesOf("timeZone")])].sort();
  const invite = `${env().NEXT_PUBLIC_SITE_URL}/i/${profile.invite_code}`;
  const notice = typeof params.github === "string" ? GITHUB_RESULT[params.github] : undefined;

  return (
    <div className="max-w-2xl">
      <PageHeader title="Settings">Logged in as {user?.email}</PageHeader>
      <div className="grid gap-14">
        <ActionForm action={saveSettings} className="grid gap-6">
          <TextField name="displayName" label="Display name" hint="Shown on public pages you choose to publish." defaultValue={profile.display_name} maxLength={60} required />
          <SelectField name="timezone" label="Timezone" defaultValue={profile.timezone}>{zones.map((z) => <option key={z}>{z}</option>)}</SelectField>
          <SelectField name="coolingOffHours" label="Offer a pause before leaving a project" hint="A suggestion only. You can always leave straight away." defaultValue={String(profile.cooling_off_hours)}>
            <option value="0">Don’t offer</option><option value="24">24 hours</option><option value="48">48 hours</option><option value="72">72 hours</option>
          </SelectField>
          {features.email() && <CheckField name="weeklyEmail" label="Email me on Fridays to review my week" hint="One email a week, and a link in each to stop." defaultChecked={profile.weekly_email_opt_in} />}
          <div><SubmitButton pendingLabel="Saving">Save settings</SubmitButton></div>
        </ActionForm>

        <Section title="Appearance"><ThemeToggle theme={jar.get("one_theme")?.value === "light" ? "light" : "dark"} /></Section>

        <Section title="GitHub">
          {notice && <p role="status">{notice}</p>}
          {github ? (
            <>
              <p className="text-muted">Connected as {github.login}. ONE can read your public repositories and nothing else.</p>
              <form action={disconnectGitHub}><Button type="submit" variant="secondary" size="sm">Disconnect GitHub</Button></form>
            </>
          ) : features.githubConnect() ? (
            <>
              <p className="text-muted">Connect to choose from your public repositories. ONE never asks for access to private code.</p>
              {/* A plain link: this route redirects to github.com. */}
              <a href="/api/github/connect" className="text-link justify-self-start py-1">Connect GitHub</a>
            </>
          ) : <p className="text-muted">You can link any public repository from your project page by pasting its address. No connection needed.</p>}
        </Section>

        <Section title="Invite a developer">
          <p className="text-muted">Know somebody with eleven unfinished repositories? {(invited ?? 0) > 0 && `${plural(invited ?? 0, "person", "people")} joined from your link.`}</p>
          <div className="flex flex-wrap items-center gap-3"><code className="font-mono text-sm break-all">{invite}</code><CopyButton value={invite} variant="secondary" size="sm">Copy link</CopyButton></div>
        </Section>

        <Section title="Your data">
          <a href="/api/export" download className="text-link justify-self-start py-1">Download everything as JSON</a>
          <form action={signOut}><Button type="submit" variant="secondary" size="sm">Log out</Button></form>
        </Section>

        <Section title="Delete account">
          <p className="text-muted">This removes every project, idea, review and public page. It can’t be undone.</p>
          <ActionForm action={deleteAccount} className="grid max-w-sm gap-3">
            <TextField name="confirm" label="Type “delete” to confirm" autoComplete="off" autoCapitalize="none" />
            <div><SubmitButton variant="danger" size="sm" pendingLabel="Deleting">Delete my account</SubmitButton></div>
          </ActionForm>
        </Section>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return <section className="grid gap-4 border-t border-line pt-8"><h2 className="text-lg font-semibold">{title}</h2>{children}</section>;
}
