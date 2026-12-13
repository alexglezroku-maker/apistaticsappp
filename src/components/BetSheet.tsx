"use client";

import { useState } from "react";
import { api } from "@/lib/client";
import type { Analisis } from "@/lib/types";
import Icon from "./Icon";
import { Spinner } from "./ui";

export default function BetSheet({ a, onClose, onDone }: { a: Analisis; onClose: () => void; onDone: () => void }) {
  const [mk, setMk] = useState(a.mercados[0].key);
  const [sel, setSel] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const mercado = a.mercados.find((m) => m.key === mk)!;
  const opcion = mercado.opciones.find((o) => o.key === sel);

  async function confirmar() {
    if (!sel) return;
    setBusy(true);
    setErr("");
    try {
      await api("/api/apuestas", {
        method: "POST",
        body: JSON.stringify({ matchId: a.info.matchId, liga: a.info.liga, mercado: mk, seleccion: sel }),
      });
      onDone();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "No se pudo registrar");
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <div className="anim-fade absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="anim-sheet pb-safe relative w-full max-w-md rounded-t-3xl border border-line border-b-0 bg-surface">
        <div className="mx-auto mt-3 h-1 w-10 rounded-full bg-line" />
        <div className="flex items-start justify-between px-5 pt-4">
          <div>
            <h2 className="text-lg font-semibold">Registrar apuesta</h2>
            <p className="mt-0.5 text-xs text-mute">{a.info.home} vs {a.info.away}</p>
          </div>
          <button onClick={onClose} aria-label="Cerrar" className="press grid h-9 w-9 place-items-center rounded-full border border-line">
            <Icon name="x" size={16} />
          </button>
        </div>

        <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto px-5 pb-1">
          {a.mercados.map((m) => (
            <button
              key={m.key}
              onClick={() => { setMk(m.key); setSel(null); }}
              className={`press shrink-0 rounded-full border px-3.5 py-2 text-[13px] font-medium ${
                m.key === mk ? "border-ink bg-ink text-black" : "border-line text-mute"
              }`}
            >
              {m.corto}
            </button>
          ))}
        </div>

        <div className="px-5 pt-4">
          <p className="mb-3 text-xs text-mute">{mercado.titulo}</p>
          <div className={`grid gap-2.5 ${mercado.opciones.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
            {mercado.opciones.map((o) => {
              const on = o.key === sel;
              return (
                <button
                  key={o.key}
                  onClick={() => setSel(o.key)}
                  className={`press rounded-2xl border p-3.5 text-left ${
                    on ? "border-accent bg-accent/10" : "border-line bg-surface2"
                  }`}
                >
                  <div className="text-[13px] leading-tight">{o.label}</div>
                  <div className={`mt-2 font-mono text-xl font-semibold ${on ? "text-accent" : ""}`}>@{o.cuota.toFixed(2)}</div>
                  <div className="mt-0.5 font-mono text-[11px] text-mute">{o.prob.toFixed(0)}%</div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="px-5 pb-5 pt-5">
          {err && <p className="mb-3 text-center text-sm text-bad">{err}</p>}
          <button
            onClick={confirmar}
            disabled={!sel || busy}
            className="press flex w-full items-center justify-center gap-2 rounded-2xl bg-accent py-4 text-[15px] font-semibold text-black disabled:bg-line disabled:text-mute"
          >
            {busy ? <Spinner /> : <Icon name="check" size={18} />}
            {opcion ? `Confirmar · ${opcion.label} @${opcion.cuota.toFixed(2)}` : "Elige una opción"}
          </button>
          <p className="mt-3 text-center text-[11px] text-mute">Cuota aproximada · Full Match 90 min</p>
        </div>
      </div>
    </div>
  );
}
