import type { Metadata } from "next";
import Link from "next/link";
import { signIn } from "@/actions/auth";
import { GitHubLogin } from "@/components/layout/github-login";
import { ActionForm, SubmitButton, TextField } from "@/components/ui/form";
import { safeNext } from "@/lib/validation/schemas";

export const metadata: Metadata = { title: "Log in" };
const ERRORS: Record<string, string> = {
  link: "That link has expired or was already used. Log in, or request a new one.",
  github: "GitHub didn’t complete the login. Try again, or use your email.",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next, error } = await searchParams;
  const message = typeof error === "string" ? ERRORS[error] : undefined;
  return (
    <>
      <h1 className="display text-3xl">Welcome back</h1>
      {message && <p role="alert" className="text-danger">{message}</p>}
      <ActionForm action={signIn} className="grid gap-5">
        <input type="hidden" name="next" value={safeNext(next)} />
        <TextField name="email" label="Email" type="email" autoComplete="email" required />
        <TextField name="password" label="Password" type="password" autoComplete="current-password" maxLength={72} required />
        <div><SubmitButton size="lg" pendingLabel="Logging in" className="w-full">Log in</SubmitButton></div>
      </ActionForm>
      <GitHubLogin />
      <div className="flex flex-wrap gap-x-6 gap-y-1 text-muted">
        <Link href="/signup" className="text-link">Create an account</Link>
        <Link href="/forgot-password" className="text-link">Forgot your password?</Link>
      </div>
    </>
  );
}
