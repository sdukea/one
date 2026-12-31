import { getUser } from "@/lib/auth/session";
import { renderCard } from "@/lib/card";
import { getDb } from "@/lib/db/server";
import { uuid } from "@/lib/validation/schemas";
import { getShipment } from "@/services/shipping";

/** The owner's own copy of the card. Works whether or not the project is public. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!(await getUser())) return new Response("Log in first.", { status: 401 });
  const db = await getDb();
  const s = uuid.safeParse(id).success ? await getShipment(db, id) : null;
  if (!s) return new Response("Not found.", { status: 404 });
  const { data: profile } = await db.from("profiles").select("display_name").single();
  const image = await renderCard({
    title: s.title,
    builder: profile?.display_name ?? "",
    milestones: s.milestones_total,
    startedAt: s.started_at,
    shippedAt: s.shipped_at,
    description: s.show_description ? s.description : null,
    link: s.show_links ? (s.deployment_url ?? s.repository_url) : null,
  });
  image.headers.set("Cache-Control", "private, no-store");
  image.headers.set("Content-Disposition", 'attachment; filename="shipped-with-one.png"');
  return image;
}
