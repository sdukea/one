import { Suspense } from "react";
import { linkRepository } from "@/actions/commitments";
import { ActionForm, SubmitButton, TextField } from "@/components/ui/form";
import { Panel } from "@/components/ui/panel";
import { relativeDay } from "@/domain/dates";
import { features } from "@/lib/env";
import { getRepository, listOwnRepositories, type GitHubFailure } from "@/lib/github/client";
import type { Commitment } from "@/services/commitments";
import { getGitHubToken } from "@/services/github";

const FAILURES: Record<GitHubFailure, string> = {
  not_found: "GitHub has no public repository by that name. If it’s private, ONE can’t see it, and that’s by design.",
  rate_limited: "GitHub is limiting requests right now. This will come back within the hour.",
  unauthorised: "GitHub no longer accepts your connection. Reconnect it in Settings.",
  unavailable: "GitHub isn’t answering. Nothing in ONE depends on it, so carry on.",
};

interface Props { commitment: Commitment; userId: string; timezone: string }

/** Streams in after the page: GitHub being slow must never hold up the project itself. */
export function Repository(props: Props) {
  return (
    <Panel aria-labelledby="repo" className="grid gap-4 sm:p-6">
      <h2 id="repo" className="font-semibold">Repository</h2>
      <Suspense fallback={<p className="text-muted">Asking GitHub</p>}>
        {props.commitment.repo_full_name ? <Linked {...props} fullName={props.commitment.repo_full_name} /> : <Unlinked {...props} />}
      </Suspense>
    </Panel>
  );
}

async function Linked({ commitment, userId, timezone, fullName }: Props & { fullName: string }) {
  const token = features.githubConnect() ? await getGitHubToken(userId) : undefined;
  let result = await getRepository(fullName, token);
  // A revoked token should not hide a repository anyone can read.
  if (!result.ok && result.error === "unauthorised") result = await getRepository(fullName);
  return (
    <div className="grid gap-4">
      {result.ok ? (
        <>
          <div>
            <a href={result.data.repo.html_url} target="_blank" rel="noreferrer" className="text-link break-all">{result.data.repo.full_name}</a>
            <p className="text-sm text-muted">
              {[result.data.repo.language, `${result.data.repo.open_issues_count} open issues and pull requests`, result.data.repo.pushed_at && `last push ${relativeDay(result.data.repo.pushed_at, timezone).toLowerCase()}`].filter(Boolean).join(", ")}
            </p>
          </div>
          {result.data.commits.length > 0 ? (
            <ul className="grid gap-2">
              {result.data.commits.map((c) => (
                <li key={c.sha} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 text-sm">
                  <a href={c.html_url} target="_blank" rel="noreferrer" className="font-mono text-muted hover:text-ink">{c.sha.slice(0, 7)}</a>
                  <span className="min-w-0 truncate">{c.commit.message.split("\n")[0]}</span>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-muted">No commits yet.</p>}
          <p className="text-sm text-muted">For context only. Commits don’t count as progress here; milestones do.</p>
        </>
      ) : (
        <p className="text-muted"><span className="break-all text-ink">{fullName}</span>. {FAILURES[result.error]}</p>
      )}
      <ActionForm action={linkRepository}>
        <input type="hidden" name="id" value={commitment.id} />
        <input type="hidden" name="repo" value="" />
        <SubmitButton variant="quiet" size="sm" className="-ml-3">Unlink repository</SubmitButton>
      </ActionForm>
    </div>
  );
}

async function Unlinked({ commitment, userId }: Props) {
  const token = features.githubConnect() ? await getGitHubToken(userId) : undefined;
  const repos = token ? await listOwnRepositories(token) : null;
  return (
    <ActionForm action={linkRepository} className="grid gap-3">
      <input type="hidden" name="id" value={commitment.id} />
      <TextField name="repo" label="Public GitHub repository" hint="Paste a link or type owner/name." placeholder="owner/name" list="own-repos" autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={300} required />
      {repos?.ok && <datalist id="own-repos">{repos.data.map((r) => <option key={r.full_name} value={r.full_name} />)}</datalist>}
      <div><SubmitButton variant="secondary" size="sm" pendingLabel="Linking">Link repository</SubmitButton></div>
    </ActionForm>
  );
}
