import type { Metadata } from "next";
import Link from "next/link";
import { signUp } from "@/actions/auth";
import { GitHubLogin } from "@/components/layout/github-login";
import { ActionForm, SubmitButton, TextField } from "@/components/ui/form";

export const metadata: Metadata = { title: "Sign up" };

export default async function SignUpPage({ searchParams }: PageProps<"/signup">) {
  const { project } = await searchParams;
  const name = typeof project === "string" ? project.trim().slice(0, 80) : "";
  return (
    <>
      <div className="grid gap-3">
        <h1 className="display text-2xl">{name ? "Good choice." : "Make your commitment"}</h1>
        <p className="text-lg text-muted">{name ? <>Create an account and we’ll start with <span className="text-ink">{name}</span>.</> : "Create an account, then choose the project you’re going to finish."}</p>
      </div>
      <ActionForm action={signUp} className="grid gap-5">
        <input type="hidden" name="project" value={name} />
        <TextField name="email" label="Email" type="email" autoComplete="email" required />
        <TextField name="password" label="Password" type="password" autoComplete="new-password" hint="At least 10 characters." minLength={10} maxLength={72} required />
        <div><SubmitButton size="lg" pendingLabel="Creating account" className="w-full">Create account</SubmitButton></div>
      </ActionForm>
      <GitHubLogin />
      <p className="text-muted">Already have an account? <Link href="/login" className="text-link">Log in</Link></p>
    </>
  );
}
