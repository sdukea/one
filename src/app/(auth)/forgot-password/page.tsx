import type { Metadata } from "next";
import Link from "next/link";
import { requestPasswordReset } from "@/actions/auth";
import { ActionForm, SubmitButton, TextField } from "@/components/ui/form";

export const metadata: Metadata = { title: "Reset your password" };

export default function ForgotPasswordPage() {
  return (
    <>
      <h1 className="display text-2xl">Reset your password</h1>
      <ActionForm action={requestPasswordReset} className="grid gap-5">
        <TextField name="email" label="Email" type="email" autoComplete="email" required />
        <div><SubmitButton pendingLabel="Sending" className="w-full">Send reset link</SubmitButton></div>
      </ActionForm>
      <p><Link href="/login" className="text-link text-muted">Back to log in</Link></p>
    </>
  );
}
