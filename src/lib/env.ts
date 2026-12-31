import "server-only";
import { z } from "zod";

const blank = (v: unknown) => (v === "" ? undefined : v);
const optional = z.preprocess(blank, z.string().optional());

const schema = z.object({
  NEXT_PUBLIC_SITE_URL: z.url().transform((u) => u.replace(/\/$/, "")),
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(20),
  SUPABASE_SECRET_KEY: z.string().min(20),
  APP_SECRET: z.string().refine((s) => Buffer.from(s, "base64").length === 32, "must be 32 bytes, base64 encoded"),
  NEXT_PUBLIC_GITHUB_LOGIN: optional,
  GITHUB_CLIENT_ID: optional,
  GITHUB_CLIENT_SECRET: optional,
  OPENAI_API_KEY: optional,
  OPENAI_MODEL: z.preprocess(blank, z.string().default("gpt-5-mini")),
  RESEND_API_KEY: optional,
  EMAIL_FROM: optional,
  CRON_SECRET: optional,
});

let cached: z.infer<typeof schema> | undefined;

/** Validated on first use, not at import, so `next build` works without secrets. */
export function env() {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const names = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Environment is misconfigured. ${names}. See .env.example.`);
  }
  return (cached = parsed.data);
}

export const features = {
  githubLogin: () => env().NEXT_PUBLIC_GITHUB_LOGIN === "true",
  githubConnect: () => Boolean(env().GITHUB_CLIENT_ID && env().GITHUB_CLIENT_SECRET),
  suggestions: () => Boolean(env().OPENAI_API_KEY),
  email: () => Boolean(env().RESEND_API_KEY && env().EMAIL_FROM && env().CRON_SECRET),
};
