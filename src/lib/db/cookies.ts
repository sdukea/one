/**
 * Supabase's helper leaves session cookies readable by scripts so a browser client can use
 * them. ONE has no browser client, so injected script should not be able to read them either.
 */
export const sessionCookies = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  secure: process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://") ?? false,
};
