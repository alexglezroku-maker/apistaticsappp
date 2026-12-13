import { doublePrecision, integer, pgTable, real, serial, text, timestamp } from "drizzle-orm/pg-core";

export const cache = pgTable("cache", {
  key: text("key").primaryKey(),
  data: text("data").notNull(),
  ts: doublePrecision("ts").notNull(),
});

export const apuestas = pgTable("apuestas", {
  id: serial("id").primaryKey(),
  deviceId: text("device_id").notNull(),
  matchId: integer("match_id").notNull(),
  liga: text("liga").notNull(),
  ligaNombre: text("liga_nombre").notNull(),
  local: text("local").notNull(),
  visitante: text("visitante").notNull(),
  localCrest: text("local_crest"),
  visitanteCrest: text("visitante_crest"),
  utcDate: text("utc_date").notNull(),
  mercado: text("mercado").notNull(),
  mercadoCorto: text("mercado_corto").notNull(),
  seleccion: text("seleccion").notNull(),
  seleccionLabel: text("seleccion_label").notNull(),
  cuota: real("cuota").notNull(),
  probSeleccion: real("prob_seleccion").notNull(),
  probLocal: real("prob_local"),
  probEmpate: real("prob_empate"),
  probVisitante: real("prob_visitante"),
  xgLocal: real("xg_local"),
  xgVisitante: real("xg_visitante"),
  estado: text("estado").notNull().default("pendiente"),
  resultado: text("resultado"),
  comentario: text("comentario"),
  creadaEn: timestamp("creada_en").notNull().defaultNow(),
  verificadoEn: timestamp("verificado_en"),
});
