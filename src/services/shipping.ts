import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cache } from "react";
import { unwrap } from "@/lib/action";
import type { Db } from "@/lib/db/server";
import { env } from "@/lib/env";
import type { Database, Tables } from "@/types/database";

export type Shipment = Tables<"shipping_records">;
export type PublicShipment = Database["public"]["Functions"]["get_public_shipment"]["Returns"][number];

export async function listShipments(db: Db): Promise<Shipment[]> {
  return unwrap(await db.from("shipping_records").select("*").order("shipped_at", { ascending: false }).limit(100));
}

export async function countShipments(db: Db): Promise<number> {
  const { count, error } = await db.from("shipping_records").select("*", { count: "exact", head: true });
  if (error) throw error;
  return count ?? 0;
}

export async function getShipment(db: Db, id: string): Promise<Shipment | null> {
  const { data, error } = await db.from("shipping_records").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

/** Reads through the anonymous role, so this page sees exactly what a stranger may see. */
export const getPublicShipment = cache(async (slug: string): Promise<PublicShipment | null> => {
  if (!/^[a-f0-9]{32}$/.test(slug)) return null;
  const db = createClient<Database>(env().NEXT_PUBLIC_SUPABASE_URL, env().NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return unwrap(await db.rpc("get_public_shipment", { p_slug: slug }))[0] ?? null;
});
