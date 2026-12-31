"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { toFailure } from "@/lib/action";
import type { ActionState } from "@/lib/action-state";
import { getUser } from "@/lib/auth/session";
import { getAdminDb } from "@/lib/db/admin";
import { getDb } from "@/lib/db/server";
import { env, features } from "@/lib/env";
import { allow, clientIp, TOO_MANY } from "@/lib/rate-limit";
import { emailSchema, newPasswordSchema, safeNext, signInSchema, signUpSchema } from "@/lib/validation/schemas";

const fail = (message: string): ActionState => ({ status: "error", message });

export async function signUp(_: ActionState, form: FormData): Promise<ActionState> {
  const parsed = signUpSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return toFailure(parsed.error);
  if (!(await allow("signup", await clientIp(), 20, 3600))) return fail(TOO_MANY);

  // Carried over from the landing page so onboarding can start with it filled in.
  const project = form.get("project");
  if (typeof project === "string" && project.trim()) {
    (await cookies()).set("one_project", project.trim().slice(0, 80), { httpOnly: true, sameSite: "lax", maxAge: 86_400, path: "/" });
  }

  const db = await getDb();
  const { data, error } = await db.auth.signUp({
    ...parsed.data,
    options: { emailRedirectTo: `${env().NEXT_PUBLIC_SITE_URL}/auth/callback?next=/welcome` },
  });
  if (error) {
    if (error.code === "user_already_exists") return fail("There’s already an account with that email. Log in instead.");
    if (error.code === "weak_password") return fail("That password is too easy to guess. Try a longer one.");
    if (error.code === "over_email_send_rate_limit" || error.status === 429) return fail(TOO_MANY);
    console.error("signup_failed", error.code);
    return fail("We couldn’t create the account. Try again in a minute.");
  }
  // Without a session, the project requires email confirmation.
  if (!data.session) return { status: "success", message: `Check ${parsed.data.email} for a link to finish signing up.`, at: Date.now() };
  redirect("/welcome");
}

export async function signIn(_: ActionState, form: FormData): Promise<ActionState> {
  const parsed = signInSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return toFailure(parsed.error);
  const ip = await clientIp();
  const [byIp, byAccount] = await Promise.all([
    allow("login-ip", ip, 50, 900),
    allow("login-account", `${ip} ${parsed.data.email}`, 10, 900),
  ]);
  if (!byIp || !byAccount) return fail(TOO_MANY);

  const { error } = await (await getDb()).auth.signInWithPassword(parsed.data);
  if (error) {
    if (error.code === "email_not_confirmed") return fail("Confirm your email first. The link is in your inbox.");
    if (error.code === "invalid_credentials") return fail("That email and password don’t match.");
    if (error.status === 429) return fail(TOO_MANY);
    console.error("login_failed", error.code);
    return fail("We couldn’t log you in. Try again in a minute.");
  }
  redirect(safeNext(form.get("next")));
}

export async function signInWithGitHub() {
  if (!features.githubLogin()) redirect("/login?error=github");
  const { data, error } = await (await getDb()).auth.signInWithOAuth({
    provider: "github",
    options: { redirectTo: `${env().NEXT_PUBLIC_SITE_URL}/auth/callback?next=/today` },
  });
  redirect(error || !data.url ? "/login?error=github" : data.url);
}

export async function signOut() {
  await (await getDb()).auth.signOut({ scope: "local" });
  redirect("/");
}

export async function requestPasswordReset(_: ActionState, form: FormData): Promise<ActionState> {
  const parsed = emailSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return toFailure(parsed.error);
  if (!(await allow("reset", await clientIp(), 5, 3600))) return fail(TOO_MANY);
  const { error } = await (await getDb()).auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${env().NEXT_PUBLIC_SITE_URL}/auth/callback?next=/reset-password`,
  });
  if (error) console.error("reset_failed", error.code);
  // The same answer either way, so this form can't be used to find out who has an account.
  return { status: "success", message: "If that address has an account, a reset link is on its way.", at: Date.now() };
}

export async function setNewPassword(_: ActionState, form: FormData): Promise<ActionState> {
  const parsed = newPasswordSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return toFailure(parsed.error);
  const { error } = await (await getDb()).auth.updateUser(parsed.data);
  if (error) {
    if (error.code === "same_password") return fail("That’s already your password. Pick a new one.");
    return fail("This reset link has expired. Request a new one.");
  }
  redirect("/today");
}

export async function deleteAccount(_: ActionState, form: FormData): Promise<ActionState> {
  if (form.get("confirm") !== "delete") return { status: "error", message: "Type “delete” to confirm.", fieldErrors: { confirm: ["Type “delete” to confirm."] } };
  const user = await getUser();
  if (!user) return fail("Your session ended. Log in again.");
  const { error } = await getAdminDb().auth.admin.deleteUser(user.id);
  if (error) {
    console.error("delete_account_failed", error.code);
    return fail("We couldn’t delete the account. Nothing was removed. Try again.");
  }
  await (await getDb()).auth.signOut({ scope: "local" });
  (await cookies()).delete("one_project");
  redirect("/");
}
