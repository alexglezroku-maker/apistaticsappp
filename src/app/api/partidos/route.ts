import { COMPETICIONES } from "@/lib/constants";
import { jerr } from "@/lib/device";
import { DEMO, listarPartidos } from "@/lib/football";
import type { PartidoLite } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function GET(req: Request) {
  const liga = new URL(req.url).searchParams.get("liga") ?? "";
  if (!COMPETICIONES.some((c) => c.id === liga)) return jerr("Liga no válida");
  try {
    const { matches, origen } = await listarPartidos(liga);
    const partidos: PartidoLite[] = matches.map((m) => ({
      id: m.id,
      utcDate: m.utcDate,
      home: m.homeTeam.name || m.homeTeam.shortName || "?",
      away: m.awayTeam.name || m.awayTeam.shortName || "?",
      homeCrest: m.homeTeam.crest ?? null,
      awayCrest: m.awayTeam.crest ?? null,
      matchday: m.matchday ?? null,
    }));
    return Response.json({ partidos, origen, demo: DEMO });
  } catch (e) {
    return jerr(e instanceof Error ? e.message : "Error buscando partidos", 502);
  }
}
