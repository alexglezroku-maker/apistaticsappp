import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { apuestas } from "@/db/schema";
import { getDevice, jerr } from "@/lib/device";
import type { Resumen } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const dev = getDevice(req);
  if (!dev) return jerr("Dispositivo no válido", 401);
  const rows = await db.select().from(apuestas).where(eq(apuestas.deviceId, dev)).orderBy(asc(apuestas.id));

  const cerradas = rows.filter((r) => r.estado === "acierto" || r.estado === "fallo");
  const aciertos = cerradas.filter((r) => r.estado === "acierto").length;
  const fallos = cerradas.length - aciertos;
  const pendientes = rows.length - cerradas.length;

  let racha = 0;
  for (let i = cerradas.length - 1; i >= 0; i--) {
    if (cerradas[i].estado === "acierto") racha++;
    else break;
  }

  const mk = new Map<string, { total: number; aciertos: number }>();
  for (const r of cerradas) {
    const cur = mk.get(r.mercadoCorto) ?? { total: 0, aciertos: 0 };
    cur.total++;
    if (r.estado === "acierto") cur.aciertos++;
    mk.set(r.mercadoCorto, cur);
  }

  const out: Resumen = {
    aciertos,
    fallos,
    pendientes,
    efectividad: cerradas.length ? (aciertos / cerradas.length) * 100 : 0,
    cuotaMedia: rows.length ? rows.reduce((s, r) => s + r.cuota, 0) / rows.length : 0,
    racha,
    ultimos: cerradas.slice(-12).map((r) => r.estado as "acierto" | "fallo"),
    porMercado: [...mk.entries()]
      .map(([mercado, v]) => ({ mercado, ...v }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 6),
  };
  return Response.json(out);
}
