export type Opcion = { key: string; label: string; prob: number; cuota: number };
export type MercadoOut = { key: string; titulo: string; corto: string; opciones: Opcion[] };

export type PartidoLite = {
  id: number;
  utcDate: string;
  home: string;
  away: string;
  homeCrest?: string | null;
  awayCrest?: string | null;
  matchday?: number | null;
};

export type H2HOut = { partidos: number; winsA: number; winsB: number; draws: number };

export type Analisis = {
  info: {
    matchId: number;
    liga: string;
    ligaNombre: string;
    home: string;
    away: string;
    homeCrest?: string | null;
    awayCrest?: string | null;
    utcDate: string;
  };
  p: {
    p1: number;
    pX: number;
    p2: number;
    over15: number;
    over25: number;
    over35: number;
    btts: number;
    xgL: number;
    xgV: number;
    xgT: number;
    golesMedio: number;
  };
  pred: { label: string; prob: number; confianza: "ALTA" | "MEDIA" | "BAJA" };
  forma: { home: number | null; away: number | null };
  pos: { home: number | null; away: number | null };
  h2h: H2HOut | null;
  mercados: MercadoOut[];
  texto: string;
  ia: boolean;
  demo: boolean;
};

export type ApuestaRow = {
  id: number;
  matchId: number;
  liga: string;
  ligaNombre: string;
  local: string;
  visitante: string;
  localCrest: string | null;
  visitanteCrest: string | null;
  utcDate: string;
  mercado: string;
  mercadoCorto: string;
  seleccionLabel: string;
  cuota: number;
  probSeleccion: number;
  estado: "pendiente" | "acierto" | "fallo";
  resultado: string | null;
  comentario: string | null;
  creadaEn: string;
  live: { status: string; fh: number | null; fa: number | null } | null;
};

export type Resumen = {
  aciertos: number;
  fallos: number;
  pendientes: number;
  efectividad: number;
  cuotaMedia: number;
  racha: number;
  ultimos: ("acierto" | "fallo")[];
  porMercado: { mercado: string; total: number; aciertos: number }[];
};

export type Config = {
  demo: boolean;
  ia: boolean;
  tarjeta: string;
  verificacion: string;
  donacion: number;
};
