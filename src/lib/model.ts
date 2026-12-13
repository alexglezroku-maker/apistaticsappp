import { CUOTA_MAX, CUOTA_MIN, MARGEN_CASA, RHO_DC } from "./constants";

export type Stats = {
  partidos: number;
  gf: number;
  gc: number;
  forma: number; // 0..1
  posicion?: number;
  factorPos?: number;
  gfCasa?: number;
  gfFuera?: number;
};

export type H2H = {
  partidos: number;
  winsA: number;
  winsB: number;
  draws: number;
  rateA: number;
  rateB: number;
};

export type Probs = {
  "1": number;
  X: number;
  "2": number;
  over_05: number;
  under_05: number;
  over_15: number;
  under_15: number;
  over_25: number;
  under_25: number;
  over_35: number;
  under_35: number;
  btts: number;
  win_nil_l: number;
  win_nil_v: number;
  dnb_l: number;
  dnb_v: number;
  ah_l1: number;
  ah_v1: number;
  xgL: number;
  xgV: number;
  xgT: number;
  golesMedio: number;
};

function poissonPmf(k: number, lam: number): number {
  if (lam <= 0) return k === 0 ? 1 : 0;
  let f = 1;
  for (let i = 2; i <= k; i++) f *= i;
  return (Math.exp(-lam) * Math.pow(lam, k)) / f;
}

/** Matriz Dixon-Coles (corrección de marcadores bajos). */
export function dcMatrix(lamL: number, lamV: number, rho = RHO_DC, maxg = 9): number[][] {
  const P: number[][] = [];
  for (let i = 0; i <= maxg; i++) {
    P[i] = [];
    for (let j = 0; j <= maxg; j++) P[i][j] = poissonPmf(i, lamL) * poissonPmf(j, lamV);
  }
  P[0][0] *= 1 - lamL * lamV * rho;
  P[0][1] *= 1 + lamL * rho;
  P[1][0] *= 1 + lamV * rho;
  P[1][1] *= 1 - rho;
  let s = 0;
  for (const row of P) for (let j = 0; j < row.length; j++) {
    if (row[j] < 0) row[j] = 0;
    s += row[j];
  }
  if (s > 0) for (const row of P) for (let j = 0; j < row.length; j++) row[j] /= s;
  return P;
}

export function expectedGoals(sl: Stats, sv: Stats, h2h: H2H | null, localia = 0.45) {
  let xgL = sl.gf * 0.58 + sv.gc * 0.42 + 0.1;
  let xgV = sv.gf * 0.58 + sl.gc * 0.42 + 0.1;
  xgL *= 0.75 + sl.forma * 0.5;
  xgV *= 0.75 + sv.forma * 0.5;
  if (sl.factorPos !== undefined) xgL *= 0.88 + sl.factorPos * 0.24;
  if (sv.factorPos !== undefined) xgV *= 0.88 + sv.factorPos * 0.24;
  if (sl.gfCasa !== undefined && sv.gfFuera !== undefined) {
    xgL = (xgL + sl.gfCasa * 0.5) / 1.5;
    xgV = (xgV + sv.gfFuera * 0.5) / 1.5;
  }
  if (h2h) {
    xgL *= 0.88 + h2h.rateA * 0.3;
    xgV *= 0.88 + h2h.rateB * 0.3;
  }
  xgL *= 1 + localia * 0.1;
  xgL = Math.max(0.25, Math.min(4, xgL));
  xgV = Math.max(0.25, Math.min(4, xgV));
  return { xgL, xgV };
}

export function calcularProbs(P: number[][], xgL: number, xgV: number): Probs {
  const a = {
    h: 0, d: 0, v: 0, o05: 0, o15: 0, o25: 0, o35: 0, btts: 0, wnl: 0, wnv: 0, ah_l: 0, ah_v: 0, goles: 0,
  };
  for (let i = 0; i < P.length; i++) {
    for (let j = 0; j < P[i].length; j++) {
      const p = P[i][j];
      const t = i + j;
      if (i > j) a.h += p; else if (i === j) a.d += p; else a.v += p;
      if (t > 0) a.o05 += p;
      if (t > 1) a.o15 += p;
      if (t > 2) a.o25 += p;
      if (t > 3) a.o35 += p;
      if (i > 0 && j > 0) a.btts += p;
      if (i > 0 && j === 0) a.wnl += p;
      if (j > 0 && i === 0) a.wnv += p;
      if (i - j >= 2) a.ah_l += p;
      if (j - i >= 2) a.ah_v += p;
      a.goles += p * t;
    }
  }
  const pc = (x: number) => x * 100;
  const nd = Math.max(1 - a.d, 0.001);
  return {
    "1": pc(a.h), X: pc(a.d), "2": pc(a.v),
    over_05: pc(a.o05), under_05: pc(1 - a.o05),
    over_15: pc(a.o15), under_15: pc(1 - a.o15),
    over_25: pc(a.o25), under_25: pc(1 - a.o25),
    over_35: pc(a.o35), under_35: pc(1 - a.o35),
    btts: pc(a.btts),
    win_nil_l: pc(a.wnl), win_nil_v: pc(a.wnv),
    dnb_l: pc(a.h / nd), dnb_v: pc(a.v / nd),
    ah_l1: pc(a.ah_l), ah_v1: pc(a.ah_v),
    xgL, xgV, xgT: xgL + xgV, golesMedio: a.goles,
  };
}

export function probACuota(p: number | null | undefined): number {
  if (!p || p <= 0) return CUOTA_MAX;
  const pp = Math.min(p, 99);
  return Math.round(Math.max(CUOTA_MIN, Math.min(CUOTA_MAX, (100 / pp) * (1 - MARGEN_CASA))) * 100) / 100;
}

export type MercadoDef = {
  key: string;
  titulo: string;
  corto: string;
  opciones: { key: string; label: string; fn: (m: Probs) => number }[];
};

export const MERCADOS: MercadoDef[] = [
  { key: "1X2", titulo: "Resultado final (1X2)", corto: "1X2", opciones: [
    { key: "LOCAL", label: "Local", fn: (m) => m["1"] },
    { key: "EMPATE", label: "Empate", fn: (m) => m.X },
    { key: "VISITANTE", label: "Visitante", fn: (m) => m["2"] } ] },
  { key: "DOBLE", titulo: "Doble oportunidad", corto: "Doble", opciones: [
    { key: "1X", label: "Local o empate", fn: (m) => m["1"] + m.X },
    { key: "12", label: "Local o visitante", fn: (m) => m["1"] + m["2"] },
    { key: "X2", label: "Empate o visitante", fn: (m) => m.X + m["2"] } ] },
  { key: "BTTS", titulo: "Ambos equipos marcan", corto: "BTTS", opciones: [
    { key: "SI", label: "Sí", fn: (m) => m.btts },
    { key: "NO", label: "No", fn: (m) => 100 - m.btts } ] },
  { key: "GOLES_05", titulo: "Goles Over/Under 0.5", corto: "O/U 0.5", opciones: [
    { key: "OVER", label: "Over 0.5", fn: (m) => m.over_05 },
    { key: "UNDER", label: "Under 0.5", fn: (m) => m.under_05 } ] },
  { key: "GOLES_15", titulo: "Goles Over/Under 1.5", corto: "O/U 1.5", opciones: [
    { key: "OVER", label: "Over 1.5", fn: (m) => m.over_15 },
    { key: "UNDER", label: "Under 1.5", fn: (m) => m.under_15 } ] },
  { key: "GOLES_25", titulo: "Goles Over/Under 2.5", corto: "O/U 2.5", opciones: [
    { key: "OVER", label: "Over 2.5", fn: (m) => m.over_25 },
    { key: "UNDER", label: "Under 2.5", fn: (m) => m.under_25 } ] },
  { key: "GOLES_35", titulo: "Goles Over/Under 3.5", corto: "O/U 3.5", opciones: [
    { key: "OVER", label: "Over 3.5", fn: (m) => m.over_35 },
    { key: "UNDER", label: "Under 3.5", fn: (m) => m.under_35 } ] },
  { key: "WIN_NIL", titulo: "Ganador a cero", corto: "Win Nil", opciones: [
    { key: "LOCAL", label: "Local a cero", fn: (m) => m.win_nil_l },
    { key: "VISITANTE", label: "Visitante a cero", fn: (m) => m.win_nil_v } ] },
  { key: "DNB", titulo: "Draw No Bet", corto: "DNB", opciones: [
    { key: "LOCAL", label: "Local", fn: (m) => m.dnb_l },
    { key: "VISITANTE", label: "Visitante", fn: (m) => m.dnb_v } ] },
  { key: "AH_L_M1", titulo: "Hándicap local -1", corto: "AH L-1", opciones: [
    { key: "SI", label: "Local gana por 2+", fn: (m) => m.ah_l1 },
    { key: "NO", label: "No", fn: (m) => 100 - m.ah_l1 } ] },
  { key: "AH_V_M1", titulo: "Hándicap visitante -1", corto: "AH V-1", opciones: [
    { key: "SI", label: "Visitante gana por 2+", fn: (m) => m.ah_v1 },
    { key: "NO", label: "No", fn: (m) => 100 - m.ah_v1 } ] },
];

export function verificarSeleccion(mercado: string, sel: string, h: number, a: number): boolean | null {
  const t = h + a;
  switch (mercado) {
    case "1X2": return sel === "LOCAL" ? h > a : sel === "EMPATE" ? h === a : h < a;
    case "DOBLE": return sel === "1X" ? h >= a : sel === "12" ? h !== a : h <= a;
    case "BTTS": { const b = h > 0 && a > 0; return sel === "SI" ? b : !b; }
    case "GOLES_05": return sel === "OVER" ? t > 0.5 : t < 0.5;
    case "GOLES_15": return sel === "OVER" ? t > 1.5 : t < 1.5;
    case "GOLES_25": return sel === "OVER" ? t > 2.5 : t < 2.5;
    case "GOLES_35": return sel === "OVER" ? t > 3.5 : t < 3.5;
    case "WIN_NIL": return sel === "LOCAL" ? h > 0 && a === 0 : a > 0 && h === 0;
    case "DNB": return sel === "LOCAL" ? h > a : a > h;
    case "AH_L_M1": return sel === "SI" ? h - a >= 2 : h - a < 2;
    case "AH_V_M1": return sel === "SI" ? a - h >= 2 : a - h < 2;
    default: return null;
  }
}
