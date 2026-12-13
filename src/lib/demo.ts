import type { H2H, Stats } from "./model";

export type FDTeam = { id: number; name?: string; shortName?: string; crest?: string | null };
export type FDMatch = {
  id: number;
  utcDate: string;
  status: string;
  matchday?: number | null;
  homeTeam: FDTeam;
  awayTeam: FDTeam;
  score?: { fullTime?: { home: number | null; away: number | null } };
};

function hash(s: string): number {
  let x = 2166136261;
  for (let i = 0; i < s.length; i++) {
    x ^= s.charCodeAt(i);
    x = Math.imul(x, 16777619);
  }
  return x >>> 0;
}
const rnd = (s: string) => hash(s) / 4294967295;

const POOLS: Record<string, string[]> = {
  "2014": ["Real Madrid", "FC Barcelona", "Atlético Madrid", "Sevilla FC", "Real Sociedad", "Villarreal CF", "Athletic Club", "Real Betis"],
  "2021": ["Manchester City", "Arsenal", "Liverpool", "Chelsea", "Tottenham", "Newcastle", "Aston Villa", "Brighton"],
  "2019": ["Inter", "Juventus", "AC Milan", "Napoli", "Roma", "Lazio", "Atalanta", "Fiorentina"],
  "2002": ["Bayern München", "Leverkusen", "Dortmund", "RB Leipzig", "Stuttgart", "Frankfurt", "Freiburg", "Wolfsburg"],
  "2015": ["Paris SG", "Marseille", "Monaco", "Lille", "Lyon", "Nice", "Lens", "Rennes"],
  "2001": ["Real Madrid", "Bayern München", "Manchester City", "Inter", "Paris SG", "Arsenal", "FC Barcelona", "Benfica"],
};
const GENERIC = ["Norte FC", "Sur United", "Atlético Este", "Dep. Oeste", "Real Central", "Racing Puerto", "Unión Alta", "Club Estrella"];

const teamId = (name: string) => 100000 + (hash(name) % 800000);
const team = (name: string): FDTeam => ({ id: teamId(name), name, shortName: name, crest: null });

export function demoStatus(m: FDMatch, now = Date.now()): FDMatch {
  const start = Date.parse(m.utcDate);
  const seed = String(m.id);
  const fh = Math.min(6, Math.floor(-Math.log(1 - rnd(seed + "h") * 0.98) * 1.35));
  const fa = Math.min(6, Math.floor(-Math.log(1 - rnd(seed + "a") * 0.98) * 1.05));
  if (now < start) return { ...m, status: "TIMED", score: { fullTime: { home: null, away: null } } };
  const mins = (now - start) / 60000;
  if (mins < 110) {
    const f = Math.min(1, mins / 100);
    return {
      ...m,
      status: mins > 47 && mins < 62 ? "PAUSED" : "IN_PLAY",
      score: { fullTime: { home: Math.floor(fh * f), away: Math.floor(fa * f) } },
    };
  }
  return { ...m, status: "FINISHED", score: { fullTime: { home: fh, away: fa } } };
}

export function demoMatches(liga: string, now = Date.now()): FDMatch[] {
  const pool = POOLS[liga] ?? GENERIC;
  const out: FDMatch[] = [];
  const base = new Date(now);
  base.setUTCHours(0, 0, 0, 0);
  for (let d = 0; d < 4; d++) {
    const day = new Date(base.getTime() + d * 86400000);
    const dayKey = day.toISOString().slice(0, 10);
    const order = [...pool].sort((a, b) => hash(`${liga}${dayKey}${a}`) - hash(`${liga}${dayKey}${b}`));
    const hours = [13, 15, 17, 19];
    for (let i = 0; i < 4; i++) {
      const home = order[i * 2];
      const away = order[i * 2 + 1];
      const id = 9000000 + (hash(`${liga}${dayKey}${i}`) % 9000000);
      const start = new Date(day.getTime() + hours[i] * 3600000 + (hash(home) % 3) * 900000);
      out.push({
        id,
        utcDate: start.toISOString(),
        status: "TIMED",
        matchday: 10 + d,
        homeTeam: team(home),
        awayTeam: team(away),
      });
    }
  }
  return out;
}

export function demoStats(name: string, cond: "home" | "away"): Stats {
  const pos = 1 + Math.floor(rnd(name + "pos") * 18);
  const bonus = cond === "home" ? 0.12 : -0.05;
  return {
    partidos: 20,
    gf: 0.9 + rnd(name + "gf") * 1.5 + bonus,
    gc: 0.8 + rnd(name + "gc") * 1.1,
    forma: 0.2 + rnd(name + "fm") * 0.65,
    posicion: pos,
    factorPos: 1 - (pos - 1) / 19,
  };
}

export function demoH2H(a: string, b: string): H2H {
  const n = 3 + Math.floor(rnd(a + b + "n") * 5);
  let winsA = 0, winsB = 0, draws = 0;
  for (let i = 0; i < n; i++) {
    const r = rnd(`${a}${b}${i}`);
    if (r < 0.4) winsA++; else if (r < 0.65) draws++; else winsB++;
  }
  return { partidos: n, winsA, winsB, draws, rateA: winsA / n, rateB: winsB / n };
}
