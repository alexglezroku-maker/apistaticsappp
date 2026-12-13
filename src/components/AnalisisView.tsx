"use client";

import { useCallback, useEffect, useState } from "react";
import { api, fmtCuando } from "@/lib/client";
import type { Analisis } from "@/lib/types";
import BetSheet from "./BetSheet";
import Icon from "./Icon";
import { Bar, Crest, ErrorBox, Num, Pill, Ring, SectionTitle, Skeleton, Spinner } from "./ui";

const MENSAJES = ["Leyendo la forma de ambos equipos…", "Calculando goles esperados…", "Ajustando Dixon-Coles…", "Redactando el análisis…"];

export default function AnalisisView({
  matchId,
  liga,
  onBack,
  onRegistrada,
}: {
  matchId: number;
  liga: string;
  onBack: () => void;
  onRegistrada: () => void;
}) {
  const [a, setA] = useState<Analisis | null>(null);
  const [err, setErr] = useState("");
  const [sheet, setSheet] = useState(false);
  const [msg, setMsg] = useState(0);

  const load = useCallback(() => {
    setA(null);
    setErr("");
    api<Analisis>(`/api/analisis?match=${matchId}&liga=${liga}`)
      .then(setA)
      .catch((e: Error) => setErr(e.message));
  }, [matchId, liga]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (a || err) return;
    const t = setInterval(() => setMsg((m) => (m + 1) % MENSAJES.length), 2200);
    return () => clearInterval(t);
  }, [a, err]);

  return (
    <div className="px-5 pb-10">
      <div className="flex items-center justify-between pt-5">
        <button onClick={onBack} aria-label="Volver" className="press grid h-10 w-10 place-items-center rounded-full border border-line bg-surface">
          <Icon name="back" size={18} />
        </button>
        <span className="text-xs uppercase tracking-[0.14em] text-mute">{a ? a.info.ligaNombre : "Análisis"}</span>
        <span className="h-10 w-10" />
      </div>

      {!a && !err && (
        <div className="mt-8 space-y-4">
          <div className="flex items-center justify-center gap-2 text-sm text-mute">
            <Spinner /> <span key={msg} className="anim-fade">{MENSAJES[msg]}</span>
          </div>
          <Skeleton className="h-32" />
          <Skeleton className="h-28" />
          <Skeleton className="h-40" />
        </div>
      )}
      {err && (
        <div className="mt-8">
          <ErrorBox msg={err} onRetry={load} />
        </div>
      )}

      {a && <Contenido a={a} onApostar={() => setSheet(true)} />}

      {a && sheet && (
        <BetSheet
          a={a}
          onClose={() => setSheet(false)}
          onDone={() => {
            setSheet(false);
            onRegistrada();
          }}
        />
      )}
    </div>
  );
}

function Contenido({ a, onApostar }: { a: Analisis; onApostar: () => void }) {
  const { info, p, pred } = a;
  const max = Math.max(p.p1, p.pX, p.p2);
  const conf = pred.confianza;

  return (
    <div className="space-y-6">
      {/* Cabecera del partido */}
      <section className="anim-up mt-5 text-center">
        <div className="flex items-start justify-center gap-5">
          <div className="flex w-28 flex-col items-center gap-2">
            <Crest src={info.homeCrest} name={info.home} size={60} />
            <span className="text-sm font-medium leading-tight">{info.home}</span>
          </div>
          <div className="pt-5 text-xs font-medium tracking-[0.2em] text-mute">VS</div>
          <div className="flex w-28 flex-col items-center gap-2">
            <Crest src={info.awayCrest} name={info.away} size={60} />
            <span className="text-sm font-medium leading-tight">{info.away}</span>
          </div>
        </div>
        <p className="mt-3 text-xs text-mute">{fmtCuando(info.utcDate)}</p>
        {a.demo && (
          <div className="mt-3 flex justify-center">
            <Pill>
              <Icon name="info" size={12} /> Datos de demostración
            </Pill>
          </div>
        )}
      </section>

      {/* Max dice */}
      <section className="anim-up rounded-2xl border border-line bg-surface p-4" style={{ animationDelay: "80ms" }}>
        <div className="mb-2 flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-mute">
          <Icon name="spark" size={14} className="text-accent" /> Max dice {a.ia && <span className="text-accent">· IA</span>}
        </div>
        <p className="text-[15px] leading-relaxed text-ink/90">{a.texto}</p>
      </section>

      {/* Predicción */}
      <section className="anim-up flex items-center gap-5 rounded-2xl border border-line bg-surface p-5" style={{ animationDelay: "140ms" }}>
        <Ring value={pred.prob} size={96} stroke={6}>
          <div className="text-center">
            <div className="text-xl font-semibold"><Num value={pred.prob} dec={0} suffix="%" /></div>
          </div>
        </Ring>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] uppercase tracking-[0.14em] text-mute">Predicción</p>
          <p className="mt-1 truncate text-lg font-semibold">{pred.label}</p>
          <div className="mt-2">
            <Pill tone={conf === "ALTA" ? "accent" : conf === "MEDIA" ? "ink" : "mute"}>Confianza {conf.toLowerCase()}</Pill>
          </div>
        </div>
      </section>

      {/* 1X2 */}
      <section className="anim-up" style={{ animationDelay: "200ms" }}>
        <SectionTitle>Resultado 1X2</SectionTitle>
        <div className="space-y-4 rounded-2xl border border-line bg-surface p-4">
          {[
            { l: "Local", v: p.p1 },
            { l: "Empate", v: p.pX },
            { l: "Visitante", v: p.p2 },
          ].map((r) => (
            <div key={r.l}>
              <div className="mb-1.5 flex items-baseline justify-between text-sm">
                <span className={r.v === max ? "font-medium text-ink" : "text-mute"}>{r.l}</span>
                <span className={`font-mono text-sm ${r.v === max ? "text-accent" : "text-mute"}`}>{r.v.toFixed(1)}%</span>
              </div>
              <Bar value={r.v} accent={r.v === max} />
            </div>
          ))}
        </div>
      </section>

      {/* xG */}
      <section className="anim-up" style={{ animationDelay: "250ms" }}>
        <SectionTitle>Goles esperados</SectionTitle>
        <div className="grid grid-cols-3 divide-x divide-line rounded-2xl border border-line bg-surface py-4 text-center">
          {[
            { l: "Local", v: p.xgL },
            { l: "Total", v: p.xgT, hi: true },
            { l: "Visitante", v: p.xgV },
          ].map((x) => (
            <div key={x.l}>
              <div className={`text-2xl font-semibold ${x.hi ? "text-accent" : ""}`}><Num value={x.v} dec={2} /></div>
              <div className="mt-1 text-[11px] uppercase tracking-[0.12em] text-mute">{x.l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Mercados clave */}
      <section className="anim-up" style={{ animationDelay: "300ms" }}>
        <SectionTitle>Mercados clave</SectionTitle>
        <div className="space-y-3.5 rounded-2xl border border-line bg-surface p-4">
          {[
            { l: "Over 1.5", v: p.over15 },
            { l: "Over 2.5", v: p.over25 },
            { l: "Over 3.5", v: p.over35 },
            { l: "Ambos marcan", v: p.btts },
          ].map((r) => (
            <div key={r.l} className="flex items-center gap-3">
              <span className="w-24 shrink-0 text-sm text-mute">{r.l}</span>
              <div className="flex-1"><Bar value={r.v} h={5} /></div>
              <span className="w-12 text-right font-mono text-sm">{r.v.toFixed(0)}%</span>
            </div>
          ))}
        </div>
      </section>

      {/* Contexto */}
      <section className="anim-up" style={{ animationDelay: "350ms" }}>
        <SectionTitle>Contexto</SectionTitle>
        <div className="space-y-4 rounded-2xl border border-line bg-surface p-4">
          {[
            { n: info.home, f: a.forma.home, pos: a.pos.home },
            { n: info.away, f: a.forma.away, pos: a.pos.away },
          ].map((t) => (
            <div key={t.n}>
              <div className="mb-1.5 flex items-center justify-between text-sm">
                <span className="truncate pr-3">{t.n}</span>
                <span className="shrink-0 font-mono text-xs text-mute">
                  {t.f !== null ? `forma ${(t.f * 100).toFixed(0)}%` : "sin datos"}
                  {t.pos ? ` · pos ${t.pos}` : ""}
                </span>
              </div>
              <Bar value={(t.f ?? 0) * 100} h={4} />
            </div>
          ))}
          {a.h2h && (
            <div className="border-t border-line pt-4">
              <div className="mb-2 flex items-center justify-between text-xs text-mute">
                <span className="flex items-center gap-1.5"><Icon name="swap" size={14} /> Cara a cara</span>
                <span>{a.h2h.partidos} duelos</span>
              </div>
              <div className="flex h-2 overflow-hidden rounded-full bg-line">
                <div className="bg-accent" style={{ width: `${(a.h2h.winsA / a.h2h.partidos) * 100}%` }} />
                <div className="bg-ink/30" style={{ width: `${(a.h2h.draws / a.h2h.partidos) * 100}%` }} />
                <div className="bg-ink/70" style={{ width: `${(a.h2h.winsB / a.h2h.partidos) * 100}%` }} />
              </div>
              <div className="mt-2 flex justify-between font-mono text-xs text-mute">
                <span>{a.h2h.winsA} V</span>
                <span>{a.h2h.draws} E</span>
                <span>{a.h2h.winsB} V</span>
              </div>
            </div>
          )}
        </div>
      </section>

      <p className="px-1 text-center text-[11px] leading-relaxed text-mute">
        Cuotas aproximadas · Full Match (90 min). MaxStats no es una casa de apuestas.
      </p>

      <div className="sticky bottom-24 z-10">
        <button
          onClick={onApostar}
          className="press flex w-full items-center justify-center gap-2 rounded-2xl bg-accent py-4 text-[15px] font-semibold text-black shadow-[0_10px_40px_rgba(215,255,63,0.18)]"
        >
          <Icon name="ticket" size={19} /> Registrar apuesta
        </button>
      </div>
    </div>
  );
}
