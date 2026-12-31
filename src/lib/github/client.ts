import "server-only";
import { z } from "zod";

const API = "https://api.github.com";
export type GitHubFailure = "not_found" | "rate_limited" | "unauthorised" | "unavailable";
export type GitHubResult<T> = { ok: true; data: T } | { ok: false; error: GitHubFailure };

const repoSchema = z.object({
  full_name: z.string(),
  html_url: z.url(),
  description: z.string().nullable(),
  language: z.string().nullable(),
  open_issues_count: z.number(),
  pushed_at: z.string().nullable(),
  private: z.boolean(),
});
const commitSchema = z.object({
  sha: z.string(),
  html_url: z.url(),
  commit: z.object({ message: z.string(), author: z.object({ date: z.string() }).nullable() }),
});
export type Repo = z.infer<typeof repoSchema>;
export type Commit = z.infer<typeof commitSchema>;

/**
 * One GET. Returns failures as values because GitHub being down is an expected state,
 * not an exception. Retries once, on network errors and 5xx only: a 403 or 404 will
 * not improve by asking again.
 */
async function get<T>(path: string, schema: z.ZodType<T>, token?: string, attempt = 0): Promise<GitHubResult<T>> {
  try {
    const response = await fetch(`${API}${path}`, {
      headers: {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "one-app",
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      signal: AbortSignal.timeout(4000),
      // Ten minutes of cache keeps the 60 requests/hour anonymous allowance workable.
      ...(token ? { cache: "no-store" as const } : { next: { revalidate: 600 } }),
    });
    if (response.ok) {
      const parsed = schema.safeParse(await response.json());
      return parsed.success ? { ok: true, data: parsed.data } : { ok: false, error: "unavailable" };
    }
    if (response.status === 401) return { ok: false, error: "unauthorised" };
    if (response.status === 404 || response.status === 451) return { ok: false, error: "not_found" };
    if (response.status === 403 || response.status === 429) return { ok: false, error: "rate_limited" };
    if (response.status >= 500 && attempt === 0) return get(path, schema, token, 1);
    return { ok: false, error: "unavailable" };
  } catch {
    return attempt === 0 ? get(path, schema, token, 1) : { ok: false, error: "unavailable" };
  }
}

export async function getRepository(fullName: string, token?: string) {
  const [repo, commits] = await Promise.all([
    get(`/repos/${fullName}`, repoSchema, token),
    get(`/repos/${fullName}/commits?per_page=5`, z.array(commitSchema), token),
  ]);
  if (!repo.ok) return repo;
  // An empty repository answers 409 for commits. The repository itself is still worth showing.
  return { ok: true as const, data: { repo: repo.data, commits: commits.ok ? commits.data : [] } };
}

export const listOwnRepositories = (token: string) =>
  get("/user/repos?per_page=100&sort=pushed&affiliation=owner,collaborator&visibility=public", z.array(repoSchema), token);

export async function exchangeCode(code: string, redirectUri: string): Promise<{ token: string; login: string } | null> {
  const { env } = await import("@/lib/env");
  try {
    const response = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: env().GITHUB_CLIENT_ID, client_secret: env().GITHUB_CLIENT_SECRET, code, redirect_uri: redirectUri,
      }),
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    const body = z.object({ access_token: z.string() }).safeParse(await response.json());
    if (!body.success) return null;
    const user = await get("/user", z.object({ login: z.string() }), body.data.access_token);
    return user.ok ? { token: body.data.access_token, login: user.data.login } : null;
  } catch {
    return null;
  }
}
