import type { Metadata } from "next";
import { setNewPassword } from "@/actions/auth";
import { ActionForm, SubmitButton, TextField } from "@/components/ui/form";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Choose a new password" };

export default async function ResetPasswordPage() {
  await requireUser();
  return (
    <>
      <h1 className="display text-3xl">Choose a new password</h1>
      <ActionForm action={setNewPassword} className="grid gap-5">
        <TextField name="password" label="New password" type="password" autoComplete="new-password" hint="At least 10 characters." minLength={10} maxLength={72} required />
        <div><SubmitButton pendingLabel="Saving" className="w-full">Save password</SubmitButton></div>
      </ActionForm>
    </>
  );
}
