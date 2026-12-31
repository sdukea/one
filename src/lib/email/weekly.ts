import "server-only";
import { signUnsubscribe } from "@/lib/crypto";
import { env } from "@/lib/env";

export interface WeeklyRecipient {
  user_id: string;
  email: string;
  display_name: string;
  project: string | null;
  done: number;
  total: number;
  next_step: string | null;
}

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function renderWeeklyEmail(r: WeeklyRecipient, siteUrl: string, unsubscribeUrl: string) {
  const state = r.project
    ? `${r.project}: ${r.done} of ${r.total} milestones done.`
    : "You don’t have an active project right now.";
  const next = r.project && r.next_step ? `Your next step is: ${r.next_step}` : "";
  const lines = [`Hi ${r.display_name || "there"},`, state, next, "Five questions, about three minutes. They’re easier while the week is fresh."].filter(Boolean);
  return {
    subject: r.project ? `Your week on ${r.project.replace(/[\r\n]+/g, " ")}` : "Your week in review",
    text: `${lines.join("\n\n")}\n\nReview your week: ${siteUrl}/review\n\nStop these emails: ${unsubscribeUrl}`,
    html: `<div style="font:16px/1.6 system-ui,sans-serif;max-width:34em;color:#14241f">${lines
      .map((l) => `<p>${escapeHtml(l)}</p>`)
      .join("")}<p><a href="${siteUrl}/review" style="color:#14241f;font-weight:600">Review your week</a></p><p style="font-size:14px;color:#4a6055">You asked for this email in ONE’s settings. <a href="${unsubscribeUrl}" style="color:#4a6055">Stop these emails</a></p></div>`,
  };
}

export async function sendWeeklyEmail(r: WeeklyRecipient): Promise<boolean> {
  const site = env().NEXT_PUBLIC_SITE_URL;
  const unsubscribe = `${site}/api/unsubscribe?u=${r.user_id}&t=${signUnsubscribe(r.user_id)}`;
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env().RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: env().EMAIL_FROM,
        to: r.email,
        ...renderWeeklyEmail(r, site, unsubscribe),
        headers: { "List-Unsubscribe": `<${unsubscribe}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
      }),
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    return response.ok;
  } catch {
    return false;
  }
}
