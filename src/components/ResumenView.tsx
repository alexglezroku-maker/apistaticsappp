"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import type { Resumen } from "@/lib/types";
import Icon from "./Icon";
import { Bar, ErrorBox, Num, Ring, SectionTitle, Skeleton } from "./ui";

export default function ResumenView({ refreshKey }: { refreshKey: number }) {
  const [r, setR] = useState<Resumen | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    api<Resumen>("/api/resumen").then(setR).catch((e: Error) => setErr(e.message));
  }, [refreshKey]);

  const cerradas = r ? r.aciertos + r.fallos : 0;

  return (
    <div className="px-5 pb-8">
      <div className="pt-6">
        <h1 className="text-[28px] font-semibold tracking-tight">Resumen</h1>
        <p className="mt-1 text-sm text-mute">Cómo te va con las apuestas verificadas.</p>
      </div>

      {err && <div className="mt-6"><ErrorBox msg={err} /></div>}
      {!r && !err && (
        <div className="mt-6 space-y-3">
          <Skeleton className="h-44" />
          <Skeleton className="h-24" />
        </div>
      )}

      {r && (
        <div className="mt-6 space-y-6">
          <section className="anim-up flex items-center gap-6 rounded-2xl border border-line bg-surface p-5">
            <Ring value={r.efectividad} size={116} stroke={7}>
              <div className="text-center">
                <div className="text-3xl font-semibold"><Num value={r.efectividad} dec={0} suffix="%" /></div>
                <div className="text-[10px] uppercase tracking-[0.14em] text-mute">efectividad</div>
              </div>
            </Ring>
            <div className="flex-1 space-y-3">
              <Fila icon="check" label="Aciertos" v={r.aciertos} />
              <Fila icon="x" label="Fallos" v={r.fallos} />
              <Fila icon="clock" label="Pendientes" v={r.pendientes} />
            </div>
          </section>

          <section className="anim-up grid grid-cols-2 gap-3" style={{ animationDelay: "80ms" }}>
            <div className="rounded-2xl border border-line bg-surface p-4">
              <Icon name="flame" size={18} className="text-accent" />
              <div className="mt-3 text-2xl font-semibold"><Num value={r.racha} /></div>
              <div className="text-[11px] uppercase tracking-[0.12em] text-mute">Racha de aciertos</div>
            </div>
            <div className="rounded-2xl border border-line bg-surface p-4">
              <Icon name="target" size={18} className="text-accent" />
              <div className="mt-3 text-2xl font-semibold"><Num value={r.cuotaMedia} dec={2} /></div>
              <div className="text-[11px] uppercase tracking-[0.12em] text-mute">Cuota media</div>
            </div>
          </section>

          {r.ultimos.length > 0 && (
            <section className="anim-up" style={{ animationDelay: "140ms" }}>
              <SectionTitle>Últimos resultados</SectionTitle>
              <div className="flex gap-1.5 rounded-2xl border border-line bg-surface p-4">
                {r.ultimos.map((u, i) => (
                  <span
                    key={i}
                    className={`grid h-8 flex-1 place-items-center rounded-lg ${u === "acierto" ? "bg-accent text-black" : "bg-bad/20 text-bad"}`}
                  >
                    <Icon name={u === "acierto" ? "check" : "x"} size={14} stroke={2.2} />
                  </span>
                ))}
              </div>
            </section>
          )}

          {r.porMercado.length > 0 && (
            <section className="anim-up" style={{ animationDelay: "200ms" }}>
              <SectionTitle>Por mercado</SectionTitle>
              <div className="space-y-4 rounded-2xl border border-line bg-surface p-4">
                {r.porMercado.map((m) => (
                  <div key={m.mercado}>
                    <div className="mb-1.5 flex justify-between text-sm">
                      <span>{m.mercado}</span>
                      <span className="font-mono text-xs text-mute">{m.aciertos}/{m.total}</span>
                    </div>
                    <Bar value={(m.aciertos / m.total) * 100} accent h={5} />
                  </div>
                ))}
              </div>
            </section>
          )}

          {cerradas === 0 && (
            <p className="anim-up rounded-2xl border border-dashed border-line p-6 text-center text-sm text-mute">
              Todavía no hay apuestas cerradas. Cuando terminen tus partidos aparecerán aquí.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function Fila({ icon, label, v }: { icon: string; label: string; v: number }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="flex items-center gap-2 text-mute"><Icon name={icon} size={15} /> {label}</span>
      <span className="font-mono text-base"><Num value={v} /></span>
    </div>
  );
}
