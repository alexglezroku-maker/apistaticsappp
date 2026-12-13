import { IA_ACTIVA, textoAnalisis } from "./ai";
import { cacheGet, cacheSet } from "./cache";
import { ligaNombre } from "./constants";
import { DEMO, getMatch, obtenerContexto } from "./football";
import { calcularProbs, dcMatrix, expectedGoals, MERCADOS, probACuota } from "./model";
import type { Analisis, MercadoOut } from "./types";

export class AnalisisError extends Error {
  status: number;
  constructor(msg: string, status = 400) {
    super(msg);
    this.status = status;
  }
}

const TTL_ANALISIS = 3600;

export async function analizar(matchId: number, liga: string): Promise<Analisis> {
  const key = `analisis:v1:${DEMO ? "d" : "r"}:${matchId}`;
  const c = await cacheGet<Analisis>(key, TTL_ANALISIS);
  if (c) return c;

  const match = await getMatch(matchId);
  if (!match) throw new AnalisisError("No encontré el partido", 404);

  if (match.status !== "SCHEDULED" && match.status !== "TIMED") {
    const msg: Record<string, string> = {
      IN_PLAY: "Este partido ya está en juego.",
      PAUSED: "Este partido ya está en juego.",
      FINISHED: "Este partido ya terminó.",
      SUSPENDED: "Este partido está suspendido.",
      POSTPONED: "Este partido está aplazado.",
      CANCELLED: "Este partido está cancelado.",
    };
    throw new AnalisisError(msg[match.status] ?? `Partido no disponible (${match.status})`, 409);
  }

  const home = { id: match.homeTeam.id, name: match.homeTeam.name || match.homeTeam.shortName || "Local" };
  const away = { id: match.awayTeam.id, name: match.awayTeam.name || match.awayTeam.shortName || "Visitante" };

  let ctx;
  try {
    ctx = await obtenerContexto(home, away, liga);
  } catch (e) {
    throw new AnalisisError(e instanceof Error ? e.message : "No pude analizarlo", 422);
  }
  const { sl, sv, h2h } = ctx;

  const { xgL, xgV } = expectedGoals(sl, sv, h2h);
  const m = calcularProbs(dcMatrix(xgL, xgV), xgL, xgV);

  const maxp = Math.max(m["1"], m.X, m["2"]);
  const predLabel = maxp === m["1"] ? home.name : maxp === m["2"] ? away.name : "Empate";
  const confianza = maxp > 50 ? "ALTA" : maxp > 40 ? "MEDIA" : "BAJA";

  const mercados: MercadoOut[] = MERCADOS.map((d) => ({
    key: d.key,
    titulo: d.titulo,
    corto: d.corto,
    opciones: d.opciones.map((o) => {
      const prob = o.fn(m);
      return { key: o.key, label: o.label, prob, cuota: probACuota(prob) };
    }),
  }));

  const h2hTxt = h2h
    ? `${h2h.winsA}V ${home.name}, ${h2h.draws}E, ${h2h.winsB}V ${away.name} en ${h2h.partidos} duelos`
    : "Sin historial";
  const { texto, ia } = await textoAnalisis({
    home: home.name,
    away: away.name,
    p1: m["1"],
    pX: m.X,
    p2: m["2"],
    xgL: m.xgL,
    xgV: m.xgV,
    xgT: m.xgT,
    over15: m.over_15,
    over25: m.over_25,
    over35: m.over_35,
    btts: m.btts,
    formaL: sl.forma ?? null,
    formaV: sv.forma ?? null,
    h2h: h2hTxt,
  });

  const out: Analisis = {
    info: {
      matchId,
      liga,
      ligaNombre: ligaNombre(liga),
      home: home.name,
      away: away.name,
      homeCrest: match.homeTeam.crest ?? null,
      awayCrest: match.awayTeam.crest ?? null,
      utcDate: match.utcDate,
    },
    p: {
      p1: m["1"], pX: m.X, p2: m["2"],
      over15: m.over_15, over25: m.over_25, over35: m.over_35, btts: m.btts,
      xgL: m.xgL, xgV: m.xgV, xgT: m.xgT, golesMedio: m.golesMedio,
    },
    pred: { label: predLabel, prob: maxp, confianza },
    forma: { home: sl.forma ?? null, away: sv.forma ?? null },
    pos: { home: sl.posicion ?? null, away: sv.posicion ?? null },
    h2h: h2h ? { partidos: h2h.partidos, winsA: h2h.winsA, winsB: h2h.winsB, draws: h2h.draws } : null,
    mercados,
    texto,
    ia: ia && IA_ACTIVA,
    demo: DEMO,
  };
  await cacheSet(key, out);
  return out;
}
