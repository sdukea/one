import "server-only";
import { unwrap } from "@/lib/action";
import type { Db } from "@/lib/db/server";
import type { IdeaCategory } from "@/domain/commitment";
import type { Tables } from "@/types/database";

export type Idea = Tables<"ideas">;
export interface IdeaFilter {
  q?: string;
  category?: IdeaCategory;
  archived?: boolean;
}

/** Characters with meaning in PostgREST filters or LIKE patterns become single-character wildcards. */
const likePattern = (q: string) => `%${q.slice(0, 80).replace(/[%_\\,()"'.:*]/g, "_")}%`;

export async function listIdeas(db: Db, { q, category, archived = false }: IdeaFilter): Promise<Idea[]> {
  let query = db.from("ideas").select("*").is("promoted_commitment_id", null);
  query = archived ? query.not("archived_at", "is", null) : query.is("archived_at", null);
  if (category) query = query.eq("category", category);
  if (q) {
    const p = likePattern(q);
    query = query.or(`title.ilike.${p},description.ilike.${p},notes.ilike.${p}`);
  }
  return unwrap(await query.order("created_at", { ascending: false }).limit(200));
}

export async function countWaitingIdeas(db: Db): Promise<number> {
  const { count, error } = await db
    .from("ideas")
    .select("*", { count: "exact", head: true })
    .is("archived_at", null)
    .is("promoted_commitment_id", null);
  if (error) throw error;
  return count ?? 0;
}

export async function getIdea(db: Db, id: string): Promise<Idea | null> {
  const { data, error } = await db.from("ideas").select("*").eq("id", id).is("promoted_commitment_id", null).maybeSingle();
  if (error) throw error;
  return data;
}
