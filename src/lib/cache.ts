import { eq } from "drizzle-orm";
import { db } from "@/db";
import { cache } from "@/db/schema";

/** Devuelve el dato cacheado o null si no existe / expiró. */
export async function cacheGet<T>(key: string, ttlSeconds: number): Promise<T | null> {
  try {
    const rows = await db.select().from(cache).where(eq(cache.key, key)).limit(1);
    const row = rows[0];
    if (!row) return null;
    if (Date.now() / 1000 - row.ts > ttlSeconds) return null;
    return JSON.parse(row.data) as T;
  } catch {
    return null;
  }
}

export async function cacheSet(key: string, data: unknown): Promise<void> {
  try {
    const ts = Date.now() / 1000;
    const json = JSON.stringify(data);
    await db
      .insert(cache)
      .values({ key, data: json, ts })
      .onConflictDoUpdate({ target: cache.key, set: { data: json, ts } });
  } catch {
    /* la caché nunca debe romper la app */
  }
}
