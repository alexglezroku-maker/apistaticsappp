"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/client";
import type { Config } from "@/lib/types";
import AnalisisView from "./AnalisisView";
import ApuestasView from "./ApuestasView";
import ExplorarView from "./ExplorarView";
import Icon from "./Icon";
import MasView from "./MasView";
import ResumenView from "./ResumenView";

type Tab = "explorar" | "apuestas" | "resumen" | "mas";

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "explorar", label: "Explorar", icon: "compass" },
  { id: "apuestas", label: "Apuestas", icon: "ticket" },
  { id: "resumen", label: "Resumen", icon: "chart" },
  { id: "mas", label: "Más", icon: "more" },
];

export default function App() {
  const [tab, setTab] = useState<Tab>("explorar");
  const [liga, setLiga] = useState<string | null>(null);
  const [match, setMatch] = useState<number | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [config, setConfig] = useState<Config | null>(null);
  const [terminos, setTerminos] = useState(false);
  const [toastMsg, setToastMsg] = useState("");

  const toast = useCallback((m: string) => {
    setToastMsg(m);
    setTimeout(() => setToastMsg(""), 2200);
  }, []);

  useEffect(() => {
    api<Config>("/api/config").then(setConfig).catch(() => undefined);
    if (!localStorage.getItem("ms_tyc")) setTerminos(true);
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
  }, []);

  function cambiarTab(t: Tab) {
    if (t === tab && t === "explorar") {
      setMatch(null);
      setLiga(null);
    }
    setTab(t);
    window.scrollTo({ top: 0 });
  }

  return (
    <div className="grain relative mx-auto min-h-dvh max-w-md overflow-x-clip">
      <div className="pt-safe relative pb-28">
        {tab === "explorar" &&
          (match && liga ? (
            <AnalisisView
              key={match}
              matchId={match}
              liga={liga}
              onBack={() => setMatch(null)}
              onRegistrada={() => {
                setMatch(null);
                setRefresh((r) => r + 1);
                setTab("apuestas");
                toast("Apuesta registrada");
                window.scrollTo({ top: 0 });
              }}
            />
          ) : (
            <ExplorarView
              liga={liga}
              onLiga={(l) => {
                setLiga(l);
                window.scrollTo({ top: 0 });
              }}
              onMatch={(id) => {
                setMatch(id);
                window.scrollTo({ top: 0 });
              }}
            />
          ))}
        {tab === "apuestas" && <ApuestasView refreshKey={refresh} onIr={() => cambiarTab("explorar")} />}
        {tab === "resumen" && <ResumenView refreshKey={refresh} />}
        {tab === "mas" && <MasView config={config} onTerminos={() => setTerminos(true)} toast={toast} />}
      </div>

      {/* Barra inferior */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 mx-auto max-w-md border-t border-line bg-bg/85 backdrop-blur-xl">
        <ul className="grid grid-cols-4">
          {TABS.map((t) => {
            const on = tab === t.id;
            return (
              <li key={t.id}>
                <button
                  onClick={() => cambiarTab(t.id)}
                  className={`press relative flex w-full flex-col items-center gap-1 py-3 text-[11px] ${on ? "text-ink" : "text-mute"}`}
                >
                  <span className={`absolute top-0 h-[2px] rounded-full bg-accent transition-all duration-300 ${on ? "w-8 opacity-100" : "w-0 opacity-0"}`} />
                  <Icon name={t.icon} size={21} stroke={on ? 2 : 1.6} />
                  {t.label}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {toastMsg && (
        <div className="toast fixed bottom-24 left-1/2 z-[60] flex items-center gap-2 rounded-full border border-line bg-surface2 px-4 py-2.5 text-sm shadow-xl">
          <Icon name="check" size={15} className="text-accent" /> {toastMsg}
        </div>
      )}

      {terminos && (
        <Terminos
          onAceptar={() => {
            localStorage.setItem("ms_tyc", "1");
            setTerminos(false);
          }}
          onCerrar={() => setTerminos(false)}
          yaAcepto={typeof window !== "undefined" && Boolean(localStorage.getItem("ms_tyc"))}
        />
      )}
    </div>
  );
}

const PUNTOS = [
  { i: "chart", t: "Cómo trabajo", d: "Modelo Dixon-Coles con forma, posición, cara a cara y localía." },
  { i: "target", t: "No soy infalible", d: "Ningún sistema garantiza aciertos ni ganancias." },
  { i: "card", t: "No soy casa de apuestas", d: "No participo en tus apuestas ni cobro comisiones. Cuotas aproximadas, 90 min." },
  { i: "spark", t: "IA que explica", d: "La IA interpreta los números del modelo; nunca los inventa." },
  { i: "shield", t: "Juega con conciencia", d: "Solo mayores de edad. Apuesta lo que puedas perder." },
];

function Terminos({ onAceptar, onCerrar, yaAcepto }: { onAceptar: () => void; onCerrar: () => void; yaAcepto: boolean }) {
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center">
      <div className="anim-fade absolute inset-0 bg-black/80 backdrop-blur-sm" />
      <div className="anim-sheet pb-safe relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-line border-b-0 bg-surface">
        <div className="px-6 pb-6 pt-7">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-accent text-black">
            <Icon name="shield" size={24} stroke={2} />
          </div>
          <h2 className="mt-4 text-2xl font-semibold tracking-tight">Antes de empezar</h2>
          <p className="mt-1 text-sm text-mute">Soy Max, tu analista de confianza. Gratis, siempre.</p>
          <ul className="mt-6 space-y-4">
            {PUNTOS.map((p) => (
              <li key={p.t} className="flex gap-3.5">
                <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line"><Icon name={p.i} size={17} /></span>
                <div>
                  <p className="text-[15px] font-medium">{p.t}</p>
                  <p className="text-[13px] leading-relaxed text-mute">{p.d}</p>
                </div>
              </li>
            ))}
          </ul>
          {yaAcepto ? (
            <button onClick={onCerrar} className="press mt-7 w-full rounded-2xl border border-line py-4 text-[15px] font-medium">
              Cerrar
            </button>
          ) : (
            <button onClick={onAceptar} className="press mt-7 w-full rounded-2xl bg-accent py-4 text-[15px] font-semibold text-black">
              Acepto y quiero empezar
            </button>
          )}
          <p className="mt-3 text-center text-[11px] text-mute">Al aceptar confirmas que eres mayor de edad y asumes tu responsabilidad.</p>
        </div>
      </div>
    </div>
  );
}
