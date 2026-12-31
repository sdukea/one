"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { runAction, unwrap } from "@/lib/action";
import type { ActionState } from "@/lib/action-state";
import { features } from "@/lib/env";
import { allow } from "@/lib/rate-limit";
import { feedbackSchema, settingsSchema, visibilitySchema, weeklyReviewSchema } from "@/lib/validation/schemas";

const refresh = () => revalidatePath("/", "layout");

export async function saveSettings(_: ActionState, form: FormData): Promise<ActionState> {
  const state = await runAction(settingsSchema, Object.fromEntries(form), async (input, { db, userId }) => {
    unwrap(
      await db
        .from("profiles")
        .update({
          display_name: input.displayName,
          timezone: input.timezone,
          cooling_off_hours: input.coolingOffHours,
          weekly_email_opt_in: features.email() && input.weeklyEmail,
        })
        .eq("id", userId)
        .select("id")
        .single(),
    );
    return "Saved.";
  });
  refresh();
  return state;
}

export async function setTheme(theme: "dark" | "light") {
  (await cookies()).set("one_theme", theme === "light" ? "light" : "dark", {
    maxAge: 31_536_000, sameSite: "lax", path: "/", httpOnly: true, secure: process.env.NODE_ENV === "production",
  });
}

export async function saveWeeklyReview(_: ActionState, form: FormData): Promise<ActionState> {
  const state = await runAction(weeklyReviewSchema, Object.fromEntries(form), async (input, { db }) => {
    unwrap(
      await db.rpc("save_weekly_review", {
        p_accomplished: input.accomplished,
        p_slowed_by: input.slowedBy,
        p_meaningful: input.meaningful,
        p_tempted: input.tempted,
        p_next_focus: input.nextFocus,
      }),
    );
    return "Review saved. You can change it until the week ends.";
  });
  refresh();
  return state;
}

export async function setVisibility(_: ActionState, form: FormData): Promise<ActionState> {
  const state = await runAction(visibilitySchema, Object.fromEntries(form), async (input, { db }) => {
    unwrap(
      await db
        .from("shipping_records")
        .update({ is_public: input.isPublic, show_description: input.showDescription, show_links: input.showLinks })
        .eq("id", input.id)
        .select("id")
        .single(),
    );
    return input.isPublic ? "Your public page is up to date." : "This project is private.";
  });
  refresh();
  return state;
}

export async function sendFeedback(_: ActionState, form: FormData): Promise<ActionState> {
  return runAction(feedbackSchema, Object.fromEntries(form), async (input, { db, userId }) => {
    if (!(await allow("feedback", userId, 10, 3600))) {
      throw { code: "ONE05", message: "That’s a lot of feedback in an hour. Try again later." };
    }
    const { error } = await db
      .from("feedback")
      .insert({ kind: input.kind, message: input.message, page: input.page, may_quote: input.mayQuote });
    if (error) throw error;
    return "Thank you. A person will read this.";
  });
}
