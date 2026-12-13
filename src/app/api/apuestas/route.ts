import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { apuestas } from "@/db/schema";
import { comentarioPost } from "@/lib/ai";
import { analizar, AnalisisError } from "@/lib/analysis";
import { COMPETICIONES } from "@/lib/constants";
import { getDevice, jerr } from "@/lib/device";
import { getMatch } from "@/lib/football";
import { verificarSeleccion } from "@/lib/model";
import type { ApuestaRow } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

type Live = { status: string; fh: number | null; fa: number | null };

export async function GET(req: Request) {
  const dev = getDevice(req);
  if (!dev) return jerr("Dispositivo no válido", 401);

  let rows = await db
    .select()
    .from(apuestas)
    .where(eq(apuestas.deviceId, dev))
    .orderBy(desc(apuestas.id))
    .limit(40);

  // Verificación perezosa: solo partidos que ya empezaron.
  const now = Date.now();
  const pend = rows.filter((r) => r.estado === "pendiente" && Date.parse(r.utcDate) <= now);
  const ids = [...new Set(pend.map((r) => r.matchId))].slice(0, 8);
  const live = new Map<number, Live>();

  await Promise.all(
    ids.map(async (id) => {
      const m = await getMatch(id);
      if (!m) return;
      const ft = m.score?.fullTime;
      live.set(id, { status: m.status, fh: ft?.home ?? null, fa: ft?.away ?? null });
    }),
  );

  let changed = false;
  for (const r of pend) {
    const l = live.get(r.matchId);
    if (!l || l.status !== "FINISHED" || l.fh === null || l.fa === null) continue;
    const ok = verificarSeleccion(r.mercado, r.seleccion, l.fh, l.fa);
    if (ok === null) continue;
    const resultado = `${l.fh}-${l.fa}`;
    const comentario = await comentarioPost({
      local: r.local,
      visitante: r.visitante,
      mercado: r.mercadoCorto,
      seleccion: r.seleccionLabel,
      acierto: ok,
      resultado,
      cuota: r.cuota,
      prob: r.probSeleccion,
    });
    await db
      .update(apuestas)
      .set({ estado: ok ? "acierto" : "fallo", resultado, comentario, verificadoEn: new Date() })
      .where(and(eq(apuestas.id, r.id), eq(apuestas.estado, "pendiente")));
    changed = true;
  }
  if (changed) {
    rows = await db
      .select()
      .from(apuestas)
      .where(eq(apuestas.deviceId, dev))
      .orderBy(desc(apuestas.id))
      .limit(40);
  }

  const out: ApuestaRow[] = rows.map((r) => ({
    id: r.id,
    matchId: r.matchId,
    liga: r.liga,
    ligaNombre: r.ligaNombre,
    local: r.local,
    visitante: r.visitante,
    localCrest: r.localCrest,
    visitanteCrest: r.visitanteCrest,
    utcDate: r.utcDate,
    mercado: r.mercado,
    mercadoCorto: r.mercadoCorto,
    seleccionLabel: r.seleccionLabel,
    cuota: r.cuota,
    probSeleccion: r.probSeleccion,
    estado: r.estado as ApuestaRow["estado"],
    resultado: r.resultado,
    comentario: r.comentario,
    creadaEn: r.creadaEn.toISOString(),
    live: r.estado === "pendiente" ? (live.get(r.matchId) ?? null) : null,
  }));
  return Response.json({ apuestas: out });
}

export async function POST(req: Request) {
  const dev = getDevice(req);
  if (!dev) return jerr("Dispositivo no válido", 401);
  const body = (await req.json().catch(() => null)) as {
    matchId?: number;
    liga?: string;
    mercado?: string;
    seleccion?: string;
  } | null;
  if (!body) return jerr("Datos no válidos");
  const { matchId, liga, mercado, seleccion } = body;
  if (!matchId || !liga || !mercado || !seleccion) return jerr("Faltan datos");
  if (!COMPETICIONES.some((c) => c.id === liga)) return jerr("Liga no válida");

  let a;
  try {
    a = await analizar(Number(matchId), liga);
  } catch (e) {
    if (e instanceof AnalisisError) return jerr(e.message, e.status);
    return jerr("No pude validar el partido", 500);
  }
  if (Date.parse(a.info.utcDate) <= Date.now()) return jerr("El partido ya comenzó", 409);

  const mk = a.mercados.find((m) => m.key === mercado);
  const op = mk?.opciones.find((o) => o.key === seleccion);
  if (!mk || !op) return jerr("Selección no válida");

  const dup = await db
    .select({ id: apuestas.id })
    .from(apuestas)
    .where(
      and(
        eq(apuestas.deviceId, dev),
        eq(apuestas.matchId, a.info.matchId),
        eq(apuestas.mercado, mercado),
        eq(apuestas.seleccion, seleccion),
        eq(apuestas.estado, "pendiente"),
      ),
    )
    .limit(1);
  if (dup.length) return jerr("Ya registraste esta apuesta", 409);

  const [row] = await db
    .insert(apuestas)
    .values({
      deviceId: dev,
      matchId: a.info.matchId,
      liga,
      ligaNombre: a.info.ligaNombre,
      local: a.info.home,
      visitante: a.info.away,
      localCrest: a.info.homeCrest ?? null,
      visitanteCrest: a.info.awayCrest ?? null,
      utcDate: a.info.utcDate,
      mercado,
      mercadoCorto: mk.corto,
      seleccion,
      seleccionLabel: op.label,
      cuota: op.cuota,
      probSeleccion: op.prob,
      probLocal: a.p.p1,
      probEmpate: a.p.pX,
      probVisitante: a.p.p2,
      xgLocal: a.p.xgL,
      xgVisitante: a.p.xgV,
    })
    .returning({ id: apuestas.id });
  return Response.json({ ok: true, id: row.id });
}

export async function DELETE(req: Request) {
  const dev = getDevice(req);
  if (!dev) return jerr("Dispositivo no válido", 401);
  const id = Number(new URL(req.url).searchParams.get("id"));
  if (!Number.isInteger(id)) return jerr("Id no válido");
  await db.delete(apuestas).where(and(eq(apuestas.id, id), eq(apuestas.deviceId, dev)));
  return Response.json({ ok: true });
}
