import { cacheGet, cacheSet } from "./cache";
import { demoH2H, demoMatches, demoStats, demoStatus, type FDMatch } from "./demo";
import type { H2H, Stats } from "./model";

export type { FDMatch };

const BASE = "https://api.football-data.org/v4";
export const FD_KEY = process.env.FOOTBALL_DATA_KEY ?? "";
export const DEMO = !FD_KEY;

const TTL_FIXTURES = 1800;
const TTL_TEAM = 7200;
const TTL_STANDINGS = 7200;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// La API gratuita permite 10 req/min → serializamos las llamadas (≈6 s entre ellas).
let last = 0;
let chain: Promise<unknown> = Promise.resolve();
function throttle(): Promise<void> {
  const p = chain.then(async () => {
    const d = Date.now() - last;
    if (d < 6100) await sleep(6100 - d);
    last = Date.now();
  });
  chain = p.catch(() => undefined);
  return p;
}

async function fdGet<T>(endpoint: string, params: Record<string, string | number> = {}, ttl = 3600): Promise<T> {
  const qs = Object.entries(params)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join("&");
  const key = `${endpoint}?${qs}`;
  const c = await cacheGet<T>(key, ttl);
  if (c !== null) return c;
  await throttle();
  let res: Response;
  try {
    res = await fetch(`${BASE}/${endpoint}${qs ? `?${qs}` : ""}`, {
      headers: { "X-Auth-Token": FD_KEY },
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    throw new Error("No pude conectar con la API de fútbol");
  }
  if (res.status === 429) throw new Error("Límite de la API alcanzado. Prueba en un minuto");
  if (!res.ok) throw new Error(`API de fútbol respondió ${res.status}`);
  const data = (await res.json()) as T;
  await cacheSet(key, data);
  return data;
}

const dayStr = (d: Date) => d.toISOString().slice(0, 10);
const isFuture = (m: FDMatch) => m.status === "SCHEDULED" || m.status === "TIMED";

/** Solo partidos que aún no han comenzado. */
export async function listarPartidos(liga: string, limite = 12): Promise<{ matches: FDMatch[]; origen: string }> {
  if (DEMO) {
    const ms = demoMatches(liga).filter((m) => Date.parse(m.utcDate) > Date.now());
    for (const m of ms) await cacheSet(`match:${m.id}`, m);
    const first = ms[0] ? dayStr(new Date(ms[0].utcDate)) : "";
    const hoy = dayStr(new Date()) === first;
    return { matches: ms.slice(0, limite), origen: hoy ? "Hoy" : "Próximos" };
  }
  const hoy = dayStr(new Date());
  try {
    const h = await fdGet<{ matches?: FDMatch[] }>(`competitions/${liga}/matches`, { dateFrom: hoy, dateTo: hoy }, TTL_FIXTURES);
    const fut = (h.matches ?? []).filter(isFuture).sort((a, b) => a.utcDate.localeCompare(b.utcDate));
    if (fut.length) return { matches: fut.slice(0, limite), origen: "Hoy" };
  } catch {
    /* seguimos con la ventana ampliada */
  }
  const hasta = dayStr(new Date(Date.now() + 90 * 86400000));
  const f = await fdGet<{ matches?: FDMatch[] }>(`competitions/${liga}/matches`, { dateFrom: hoy, dateTo: hasta }, TTL_FIXTURES);
  const futuros = (f.matches ?? []).filter(isFuture);
  if (!futuros.length) return { matches: [], origen: "Sin partidos próximos" };
  const mds = futuros.map((m) => m.matchday).filter((x): x is number => typeof x === "number");
  if (mds.length) {
    const p = Math.min(...mds);
    const j = futuros.filter((m) => m.matchday === p).sort((a, b) => a.utcDate.localeCompare(b.utcDate));
    return { matches: j.slice(0, limite), origen: `Jornada ${p}` };
  }
  futuros.sort((a, b) => a.utcDate.localeCompare(b.utcDate));
  return { matches: futuros.slice(0, limite), origen: "Próximos" };
}

export async function getMatch(id: number): Promise<FDMatch | null> {
  if (DEMO) {
    const m = await cacheGet<FDMatch>(`match:${id}`, 86400 * 30);
    return m ? demoStatus(m) : null;
  }
  try {
    const d = await fdGet<FDMatch & { matches?: FDMatch[] }>(`matches/${id}`, {}, 60);
    if (d && d.homeTeam) return d;
    if (d?.matches?.[0]) return d.matches[0];
    return null;
  } catch {
    return null;
  }
}

async function matchesEquipo(tid: number, cid: string, limite: number): Promise<FDMatch[]> {
  try {
    const d = await fdGet<{ matches?: FDMatch[] }>(
      `teams/${tid}/matches`,
      { competitions: cid, status: "FINISHED", limit: limite },
      TTL_TEAM,
    );
    return d.matches ?? [];
  } catch {
    return [];
  }
}

function pts(fh: number, fa: number, local: boolean): number {
  if (fh === fa) return 1;
  return (local ? fh > fa : fa > fh) ? 3 : 0;
}

function statsDesdeMatches(matches: FDMatch[], tid: number, cond: "home" | "away" | "all"): Stats | null {
  let ms = matches.filter(
    (m) => m.status === "FINISHED" && (m.homeTeam.id === tid || m.awayTeam.id === tid),
  );
  ms.sort((a, b) => b.utcDate.localeCompare(a.utcDate));
  if (cond === "home") ms = ms.filter((m) => m.homeTeam.id === tid);
  if (cond === "away") ms = ms.filter((m) => m.awayTeam.id === tid);
  if (!ms.length) return null;
  let tw = 0, wgf = 0, wgc = 0;
  ms.forEach((m, i) => {
    const w = Math.exp(-i / 5);
    tw += w;
    const ft = m.score?.fullTime;
    const fh = ft?.home ?? 0, fa = ft?.away ?? 0;
    if (m.homeTeam.id === tid) { wgf += w * fh; wgc += w * fa; } else { wgf += w * fa; wgc += w * fh; }
  });
  const last5 = ms.slice(0, 5);
  let fp = 0;
  for (const m of last5) {
    const ft = m.score?.fullTime;
    fp += pts(ft?.home ?? 0, ft?.away ?? 0, m.homeTeam.id === tid);
  }
  return { partidos: ms.length, gf: wgf / tw, gc: wgc / tw, forma: last5.length ? fp / 15 : 0.5 };
}

type Standings = {
  standings?: {
    type: string;
    table: {
      team: { id: number };
      position?: number;
      playedGames?: number;
      goalsFor?: number;
      goalsAgainst?: number;
      form?: string | null;
      home?: { playedGames?: number; goalsFor?: number };
      away?: { playedGames?: number; goalsFor?: number };
    }[];
  }[];
};

function statsDesdeStandings(s: Standings, tid: number): Stats | null {
  for (const t of s.standings ?? []) {
    if (t.type !== "TOTAL") continue;
    const n = t.table.length;
    for (const r of t.table) {
      if (r.team.id !== tid) continue;
      const pg = r.playedGames || 1;
      const pos = r.position ?? 10;
      const form = (r.form ?? "").replace(/,/g, "");
      const fpts = (form.match(/W/g)?.length ?? 0) * 3 + (form.match(/D/g)?.length ?? 0);
      const fmax = form.length * 3;
      const hg = Math.max(r.home?.playedGames ?? 1, 1);
      const ag = Math.max(r.away?.playedGames ?? 1, 1);
      return {
        partidos: pg,
        gf: (r.goalsFor ?? 0) / pg,
        gc: (r.goalsAgainst ?? 0) / pg,
        forma: fmax > 0 ? fpts / fmax : 0.5,
        posicion: pos,
        factorPos: 1 - (pos - 1) / Math.max(n - 1, 1),
        gfCasa: (r.home?.goalsFor ?? 0) / hg,
        gfFuera: (r.away?.goalsFor ?? 0) / ag,
      };
    }
  }
  return null;
}

async function posicionEquipo(tid: number, cid: string): Promise<{ posicion?: number; factorPos?: number } | null> {
  try {
    const s = await fdGet<Standings>(`competitions/${cid}/standings`, {}, TTL_STANDINGS);
    const st = statsDesdeStandings(s, tid);
    return st ? { posicion: st.posicion, factorPos: st.factorPos } : null;
  } catch {
    return null;
  }
}

export async function obtenerContexto(
  home: { id: number; name: string },
  away: { id: number; name: string },
  cid: string,
): Promise<{ sl: Stats; sv: Stats; h2h: H2H | null }> {
  if (DEMO) {
    return { sl: demoStats(home.name, "home"), sv: demoStats(away.name, "away"), h2h: demoH2H(home.name, away.name) };
  }
  const msHome = await matchesEquipo(home.id, cid, 50);
  const msAway = await matchesEquipo(away.id, cid, 20);

  async function resolver(ms: FDMatch[], tid: number, cond: "home" | "away"): Promise<Stats | null> {
    let st = statsDesdeMatches(ms, tid, cond);
    if ((!st || st.partidos < 3) && ms.length) {
      const all = statsDesdeMatches(ms, tid, "all");
      if (all) st = all;
    }
    if (!st || st.partidos < 3) {
      try {
        const s = await fdGet<Standings>(`competitions/${cid}/standings`, {}, TTL_STANDINGS);
        const s2 = statsDesdeStandings(s, tid);
        if (s2) return s2;
      } catch {
        /* sin standings */
      }
    } else {
      const pos = await posicionEquipo(tid, cid);
      if (pos) st = { ...st, ...pos };
    }
    return st;
  }

  const sl = await resolver(msHome, home.id, "home");
  if (!sl) throw new Error(`Sin estadísticas suficientes de ${home.name}`);
  const sv = await resolver(msAway, away.id, "away");
  if (!sv) throw new Error(`Sin estadísticas suficientes de ${away.name}`);

  const duelos = msHome.filter((m) => m.homeTeam.id === away.id || m.awayTeam.id === away.id).slice(0, 10);
  let h2h: H2H | null = null;
  if (duelos.length) {
    let wa = 0, wb = 0, dr = 0;
    for (const m of duelos) {
      const ft = m.score?.fullTime;
      const fh = ft?.home ?? 0, fa = ft?.away ?? 0;
      const aLocal = m.homeTeam.id === home.id;
      if (fh === fa) dr++;
      else if ((aLocal && fh > fa) || (!aLocal && fa > fh)) wa++;
      else wb++;
    }
    const t = duelos.length;
    h2h = { partidos: t, winsA: wa, winsB: wb, draws: dr, rateA: wa / t, rateB: wb / t };
  }
  return { sl, sv, h2h };
}
