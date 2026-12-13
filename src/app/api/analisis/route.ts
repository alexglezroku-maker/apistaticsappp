import { analizar, AnalisisError } from "@/lib/analysis";
import { COMPETICIONES } from "@/lib/constants";
import { jerr } from "@/lib/device";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const match = Number(sp.get("match"));
  const liga = sp.get("liga") ?? "";
  if (!Number.isInteger(match) || match <= 0) return jerr("Partido no válido");
  if (!COMPETICIONES.some((c) => c.id === liga)) return jerr("Liga no válida");
  try {
    return Response.json(await analizar(match, liga));
  } catch (e) {
    if (e instanceof AnalisisError) return jerr(e.message, e.status);
    return jerr(e instanceof Error ? e.message : "No pude analizarlo", 500);
  }
}
