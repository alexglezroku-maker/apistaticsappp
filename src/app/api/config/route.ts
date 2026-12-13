import { IA_ACTIVA } from "@/lib/ai";
import { DEMO } from "@/lib/football";
import type { Config } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const cfg: Config = {
    demo: DEMO,
    ia: IA_ACTIVA,
    tarjeta: process.env.TARJETA ?? "0000 0000 0000 0000",
    verificacion: process.env.NUM_VERIFICACION ?? "00000000",
    donacion: Number(process.env.DONACION_SUGERIDA ?? "100"),
  };
  return Response.json(cfg);
}
