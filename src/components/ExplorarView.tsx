"use client";

import { useCallback, useEffect, useState } from "react";
import { COMPETICIONES, ligaNombre } from "@/lib/constants";
import { api, fmtDia, fmtHora } from "@/lib/client";
import type { PartidoLite } from "@/lib/types";
import Icon from "./Icon";
import { Crest, ErrorBox, Skeleton } from "./ui";

export default function ExplorarView({
  liga,
  onLiga,
  onMatch,
}: {
  liga: string | null;
  onLiga: (id: string | null) => void;
  onMatch: (matchId: number) => void;
}) {
  if (!liga) return <Ligas onLiga={onLiga} />;
  return <Partidos liga={liga} onBack={() => onLiga(null)} onMatch={onMatch} />;
}

function Ligas({ onLiga }: { onLiga: (id: string) => void }) {
  return (
    <div className="px-5 pb-8">
      <div className="anim-up pt-6">
        <p className="text-sm text-mute">Hola, soy Max.</p>
        <h1 className="mt-1 text-[28px] font-semibold leading-tight tracking-tight">¿Qué torneo analizamos?</h1>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3">
        {COMPETICIONES.map((c, i) => (
          <button
            key={c.id}
            onClick={() => onLiga(c.id)}
            style={{ animationDelay: `${i * 35}ms` }}
            className="anim-up press group flex flex-col items-start gap-6 rounded-2xl border border-line bg-surface p-4 text-left hover:border-ink/30"
          >
            <div className="flex w-full items-center justify-between">
              <span className="grid h-9 w-9 place-items-center rounded-full border border-line bg-surface2 font-mono text-[11px] font-semibold tracking-wider text-ink transition-colors group-hover:border-accent group-hover:text-accent">
                {c.cod}
              </span>
              <Icon name="chevron" size={16} className="text-mute transition-transform group-hover:translate-x-0.5" />
            </div>
            <div>
              <div className="text-[15px] font-medium leading-tight">{c.nombre}</div>
              <div className="mt-0.5 text-xs text-mute">{c.pais}</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

function Partidos({ liga, onBack, onMatch }: { liga: string; onBack: () => void; onMatch: (id: number) => void }) {
  const [data, setData] = useState<{ partidos: PartidoLite[]; origen: string; demo: boolean } | null>(null);
  const [err, setErr] = useState("");

  const load = useCallback(() => {
    setData(null);
    setErr("");
    api<{ partidos: PartidoLite[]; origen: string; demo: boolean }>(`/api/partidos?liga=${liga}`)
      .then(setData)
      .catch((e: Error) => setErr(e.message));
  }, [liga]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="px-5 pb-8">
      <div className="flex items-center gap-3 pt-5">
        <button onClick={onBack} aria-label="Volver" className="press grid h-10 w-10 place-items-center rounded-full border border-line bg-surface">
          <Icon name="back" size={18} />
        </button>
        <div>
          <h1 className="text-lg font-semibold leading-tight">{ligaNombre(liga)}</h1>
          <p className="text-xs text-mute">{data ? data.origen : "Buscando partidos…"}</p>
        </div>
      </div>

      <p className="mt-5 flex items-center gap-2 text-xs text-mute">
        <Icon name="clock" size={14} /> Solo partidos que aún no han comenzado
      </p>

      <div className="mt-4 space-y-3">
        {!data && !err && [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[92px]" />)}
        {err && <ErrorBox msg={err} onRetry={load} />}
        {data && data.partidos.length === 0 && <ErrorBox msg="No hay partidos próximos en este torneo." />}
        {data?.partidos.map((m, i) => (
          <button
            key={m.id}
            onClick={() => onMatch(m.id)}
            style={{ animationDelay: `${i * 45}ms` }}
            className="anim-up press w-full rounded-2xl border border-line bg-surface p-4 text-left hover:border-ink/30"
          >
            <div className="mb-3 flex items-center justify-between text-[11px] text-mute">
              <span className="uppercase tracking-[0.12em]">{fmtDia(m.utcDate)}</span>
              <span className="font-mono">{fmtHora(m.utcDate)}</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                <Crest src={m.homeCrest} name={m.home} size={30} />
                <span className="truncate text-[15px] font-medium">{m.home}</span>
              </div>
              <span className="text-[11px] text-mute">vs</span>
              <div className="flex min-w-0 flex-1 items-center justify-end gap-2.5">
                <span className="truncate text-right text-[15px] font-medium">{m.away}</span>
                <Crest src={m.awayCrest} name={m.away} size={30} />
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
