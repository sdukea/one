import { notFound } from "next/navigation";
import { CARD_SIZE, renderCard } from "@/lib/card";
import { getPublicShipment } from "@/services/shipping";

export const size = CARD_SIZE;
export const contentType = "image/png";
export const alt = "A project shipped with ONE";
export const dynamic = "force-dynamic";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const s = await getPublicShipment((await params).slug);
  if (!s) notFound();
  return renderCard({
    title: s.title, builder: s.builder, milestones: s.milestones_total, startedAt: s.started_at, shippedAt: s.shipped_at,
    description: s.description, link: s.deployment_url ?? s.repository_url,
  });
}
