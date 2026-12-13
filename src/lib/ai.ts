export const IA_ACTIVA = Boolean(process.env.GEMINI_KEY);

async function gemini(prompt: string): Promise<string | null> {
  const key = process.env.GEMINI_KEY;
  if (!key) return null;
  for (const model of ["gemini-2.0-flash", "gemini-2.5-flash", "gemini-flash-latest"]) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
          signal: AbortSignal.timeout(12000),
        },
      );
      if (!res.ok) continue;
      const j = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
      const t = j.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (t) return t;
    } catch {
      /* siguiente modelo */
    }
  }
  return null;
}

export async function textoAnalisis(d: {
  home: string;
  away: string;
  p1: number;
  pX: number;
  p2: number;
  xgL: number;
  xgV: number;
  xgT: number;
  over15: number;
  over25: number;
  over35: number;
  btts: number;
  formaL: number | null;
  formaV: number | null;
  h2h: string;
}): Promise<{ texto: string; ia: boolean }> {
  const prompt = `Eres Max, analista profesional. EXPLICA este análisis ya calculado. NUNCA inventes números.
PARTIDO: ${d.home} vs ${d.away}
1X2: ${d.p1.toFixed(1)}% / ${d.pX.toFixed(1)}% / ${d.p2.toFixed(1)}%
xG: ${d.xgL.toFixed(2)} vs ${d.xgV.toFixed(2)} (total ${d.xgT.toFixed(2)})
Over 1.5: ${d.over15.toFixed(1)}%, Over 2.5: ${d.over25.toFixed(1)}%, Over 3.5: ${d.over35.toFixed(1)}%, BTTS: ${d.btts.toFixed(1)}%
Forma ${d.home}: ${d.formaL === null ? "sin datos" : Math.round(d.formaL * 100) + "%"}; forma ${d.away}: ${d.formaV === null ? "sin datos" : Math.round(d.formaV * 100) + "%"}
H2H: ${d.h2h}
2-3 frases interpretando. Menciona el mercado más respaldado. Si hay contradicción, empieza con "Ojo:". Máx 80 palabras. Español. Sin markdown.`;
  const ia = await gemini(prompt);
  if (ia) return { texto: ia, ia: true };

  const max = Math.max(d.p1, d.pX, d.p2);
  const fav = max === d.p1 ? d.home : max === d.p2 ? d.away : null;
  const partes: string[] = [];
  partes.push(
    fav
      ? `${fav} parte como favorito con un ${max.toFixed(0)}% de probabilidad de victoria.`
      : `Partido muy parejo: el empate es el resultado más probable (${d.pX.toFixed(0)}%).`,
  );
  partes.push(`Se esperan unos ${d.xgT.toFixed(1)} goles (xG ${d.xgL.toFixed(2)} vs ${d.xgV.toFixed(2)}).`);
  const mercado =
    d.over25 >= 55 ? `Over 2.5 aparece respaldado (${d.over25.toFixed(0)}%).`
    : d.over25 <= 42 ? `El modelo ve pocos goles: Under 2.5 al ${(100 - d.over25).toFixed(0)}%.`
    : `Ambos marcan ronda el ${d.btts.toFixed(0)}%.`;
  partes.push(mercado);
  return { texto: partes.join(" "), ia: false };
}

export async function comentarioPost(d: {
  local: string;
  visitante: string;
  mercado: string;
  seleccion: string;
  acierto: boolean;
  resultado: string;
  cuota: number;
  prob: number;
}): Promise<string | null> {
  const prompt = `Eres Max. Comentario breve (máx 50 palabras).
${d.local} vs ${d.visitante}: ${d.resultado}
Apuesta: ${d.mercado} → ${d.seleccion}, cuota ${d.cuota}, modelo ${d.prob.toFixed(0)}%. Usuario ${d.acierto ? "acertó" : "falló"}.
Si acertó felicita. Si falló anima. Español. Sin markdown. NO inventes datos.`;
  const ia = await gemini(prompt);
  if (ia) return ia;
  return d.acierto
    ? `Bien jugada: el ${d.resultado} dio la razón a tu selección.`
    : `No salió esta vez (${d.resultado}). Sigue con cabeza fría y analiza el siguiente.`;
}
