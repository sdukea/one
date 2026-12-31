import "server-only";
import { z } from "zod";
import { getUser } from "@/lib/auth/session";
import { getDb, type Db } from "@/lib/db/server";
import type { ActionState } from "@/lib/action-state";

const MESSAGES: Record<string, string> = {
  ONE01: "You already have an active project. Ship it, pause it or leave it before starting another.",
  ONE02: "This project is no longer active. Reload to see where it stands.",
  ONE03: "That no longer exists.",
  ONE04: "Finish every milestone before shipping, or remove the ones that stopped mattering.",
  ONE06: "Your session ended. Sign in again.",
  "23514": "Something you entered isn’t allowed. Check the fields and try again.",
};

interface DbError {
  code: string;
  message: string;
}
const isDbError = (e: unknown): e is DbError =>
  typeof e === "object" && e !== null && typeof (e as DbError).code === "string" && "message" in e;

/** Known failures become a sentence. Unknown ones are logged and described vaguely. */
export function toFailure(error: unknown): ActionState {
  if (error instanceof z.ZodError) {
    return { status: "error", message: "Check the highlighted fields.", fieldErrors: z.flattenError(error).fieldErrors };
  }
  if (isDbError(error)) {
    if (error.code === "ONE05") return { status: "error", message: error.message };
    const known = MESSAGES[error.code];
    if (known) return { status: "error", message: known };
  }
  console.error("action_failed", isDbError(error) ? { code: error.code, message: error.message } : error);
  return { status: "error", message: "That didn’t save. Nothing was changed. Try again." };
}

export type FormAction = (prev: ActionState, form: FormData) => Promise<ActionState>;

/**
 * Wraps a server action with the steps every one needs, in a fixed order:
 * authenticate, validate, run, translate errors. redirect() must be called by the
 * action after this returns, because Next.js implements it by throwing.
 */
export async function runAction<S extends z.ZodType>(
  schema: S,
  input: unknown,
  run: (input: z.output<S>, ctx: { db: Db; userId: string }) => Promise<string | void>,
): Promise<ActionState> {
  const user = await getUser();
  if (!user) return { status: "error", message: MESSAGES.ONE06! };
  try {
    const parsed = schema.parse(input);
    const message = await run(parsed, { db: await getDb(), userId: user.id });
    return { status: "success", message: message ?? undefined, at: Date.now() };
  } catch (error) {
    return toFailure(error);
  }
}

/** Supabase returns errors instead of throwing them. This makes them impossible to ignore. */
export function unwrap<T>(result: { data: T; error: DbError | null }): NonNullable<T> {
  if (result.error) throw result.error;
  return result.data as NonNullable<T>;
}
