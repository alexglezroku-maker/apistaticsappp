"use client";

import { useCallback, useEffect, useState } from "react";
import { api, fmtCuando } from "@/lib/client";
import type { ApuestaRow } from "@/lib/types";
import Icon from "./Icon";
import { Crest, ErrorBox, Pill, Skeleton, Spinner } from "./ui";

type Filtro = "todas" | "pendientes" | "cerradas";

export default function ApuestasView({ refreshKey, onIr }: { refreshKey: number; onIr: () => void }) {
  const [rows, setRows] = useState<ApuestaRow[] | null>(null);
  const [err, setErr] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("todas");
  const [loading, setLoading] = useState(false);

  const load = useCallback((silent = false) => {
    if (!silent) setLoading(true);
    setErr("");
    api<{ apuestas: ApuestaRow[] }>("/api/apuestas")
      .then((d) => setRows(d.apuestas))
      .catch((e: Error) => setErr(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  const hayVivo = rows?.some((r) => r.live && (r.live.status === "IN_PLAY" || r.live.status === "PAUSED"));
  useEffect(() => {
    if (!hayVivo) return;
    const t = setInterval(() => load(true), 60000);
    return () => clearInterval(t);
  }, [hayVivo, load]);

  async function borrar(id: number) {
    if (!window.confirm("¿Eliminar esta apuesta?")) return;
    await api(`/api/apuestas?id=${id}`, { method: "DELETE" }).catch(() => undefined);
    setRows((r) => r?.filter((x) => x.id !== id) ?? r);
  }

  const lista = (rows ?? []).filter((r) =>
    filtro === "todas" ? true : filtro === "pendientes" ? r.estado === "pendiente" : r.estado !== "pendiente",
  );

  return (
    <div className="px-5 pb-8">
      <div className="flex items-end justify-between pt-6">
        <div>
          <h1 className="text-[28px] font-semibold tracking-tight">Apuestas</h1>
          <p className="mt-1 text-sm text-mute">Seguimiento en vivo y verificación automática.</p>
        </div>
        <button onClick={() => load()} aria-label="Actualizar" className="press grid h-10 w-10 place-items-center rounded-full border border-line bg-surface">
          {loading ? <Spinner size={16} /> : <Icon name="refresh" size={17} />}
        </button>
      </div>

      <div className="mt-5 grid grid-cols-3 rounded-full border border-line bg-surface p-1 text-[13px]">
        {(["todas", "pendientes", "cerradas"] as Filtro[]).map((f) => (
          <button
            key={f}
            onClick={() => setFiltro(f)}
            className={`rounded-full py-2 font-medium capitalize transition-colors ${filtro === f ? "bg-ink text-black" : "text-mute"}`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-3">
        {!rows && !err && [0, 1, 2].map((i) => <Skeleton key={i} className="h-[132px]" />)}
        {err && <ErrorBox msg={err} onRetry={() => load()} />}
        {rows && lista.length === 0 && (
          <div className="anim-up rounded-2xl border border-dashed border-line p-8 text-center">
            <Icon name="ticket" size={28} className="mx-auto text-mute" />
            <p className="mt-3 text-sm text-mute">
              {rows.length === 0 ? "Aún no tienes apuestas registradas." : "Nada en esta categoría."}
            </p>
            {rows.length === 0 && (
              <button onClick={onIr} className="press mt-4 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-black">
                Analizar un partido
              </button>
            )}
          </div>
        )}
        {lista.map((r, i) => (
          <Tarjeta key={r.id} r={r} i={i} onBorrar={() => borrar(r.id)} />
        ))}
      </div>
    </div>
  );
}

function Estado({ r }: { r: ApuestaRow }) {
  if (r.estado === "acierto")
    return <Pill tone="accent"><Icon name="check" size={12} /> Acertaste{r.resultado ? ` · ${r.resultado}` : ""}</Pill>;
  if (r.estado === "fallo")
    return <Pill tone="bad"><Icon name="x" size={12} /> Fallaste{r.resultado ? ` · ${r.resultado}` : ""}</Pill>;
  const l = r.live;
  if (l && (l.status === "IN_PLAY" || l.status === "PAUSED"))
    return (
      <Pill tone="accent">
        <span className="live-dot h-1.5 w-1.5 rounded-full bg-accent" />
        {l.status === "PAUSED" ? "Descanso" : "En vivo"} · {l.fh ?? 0}-{l.fa ?? 0}
      </Pill>
    );
  if (l?.status === "FINISHED") return <Pill><Spinner size={11} /> Verificando</Pill>;
  if (l?.status === "POSTPONED") return <Pill tone="bad">Aplazado</Pill>;
  if (l?.status === "SUSPENDED") return <Pill tone="bad">Suspendido</Pill>;
  if (l?.status === "CANCELLED") return <Pill tone="bad">Cancelado</Pill>;
  return <Pill><Icon name="clock" size={12} /> {fmtCuando(r.utcDate)}</Pill>;
}

function Tarjeta({ r, i, onBorrar }: { r: ApuestaRow; i: number; onBorrar: () => void }) {
  const bar = r.estado === "acierto" ? "bg-accent" : r.estado === "fallo" ? "bg-bad" : "bg-line";
  return (
    <article
      style={{ animationDelay: `${i * 40}ms` }}
      className="anim-up relative overflow-hidden rounded-2xl border border-line bg-surface p-4 pl-5"
    >
      <span className={`absolute inset-y-0 left-0 w-1 ${bar}`} />
      <div className="flex items-center justify-between text-[11px] text-mute">
        <span className="uppercase tracking-[0.12em]">{r.ligaNombre} · #{r.id}</span>
        <button onClick={onBorrar} aria-label="Eliminar" className="press -m-2 p-2 text-mute hover:text-bad">
          <Icon name="trash" size={15} />
        </button>
      </div>
      <div className="mt-3 flex items-center gap-2.5">
        <Crest src={r.localCrest} name={r.local} size={26} />
        <span className="min-w-0 flex-1 truncate text-[15px] font-medium">
          {r.local} <span className="text-mute">vs</span> {r.visitante}
        </span>
        <Crest src={r.visitanteCrest} name={r.visitante} size={26} />
      </div>
      <div className="mt-3 flex items-end justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-[0.12em] text-mute">{r.mercadoCorto}</p>
          <p className="mt-0.5 text-[15px]">{r.seleccionLabel}</p>
        </div>
        <div className="text-right">
          <p className="font-mono text-xl font-semibold">@{r.cuota.toFixed(2)}</p>
          <p className="font-mono text-[11px] text-mute">modelo {r.probSeleccion.toFixed(0)}%</p>
        </div>
      </div>
      <div className="mt-3"><Estado r={r} /></div>
      {r.comentario && (
        <p className="mt-3 flex gap-2 border-t border-line pt-3 text-[13px] leading-relaxed text-ink/80">
          <Icon name="spark" size={14} className="mt-0.5 shrink-0 text-accent" /> {r.comentario}
        </p>
      )}
    </article>
  );
}
