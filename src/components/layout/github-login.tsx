import { signInWithGitHub } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { features } from "@/lib/env";

/** Rendered only when the provider is configured, so there is never a button that can't work. */
export function GitHubLogin() {
  if (!features.githubLogin()) return null;
  return (
    <form action={signInWithGitHub} className="border-t border-line pt-6">
      <Button type="submit" variant="secondary" className="w-full">Continue with GitHub</Button>
    </form>
  );
}
