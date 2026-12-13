"use client";

import { useEffect, useState } from "react";
import type { Config } from "@/lib/types";
import Icon from "./Icon";
import { Pill, SectionTitle } from "./ui";

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

export default function MasView({
  config,
  onTerminos,
  toast,
}: {
  config: Config | null;
  onTerminos: () => void;
  toast: (m: string) => void;
}) {
  const [installEvt, setInstallEvt] = useState<BIPEvent | null>(null);
  const [instalada, setInstalada] = useState(false);

  useEffect(() => {
    const h = (e: Event) => {
      e.preventDefault();
      setInstallEvt(e as BIPEvent);
    };
    window.addEventListener("beforeinstallprompt", h);
    setInstalada(window.matchMedia("(display-mode: standalone)").matches);
    return () => window.removeEventListener("beforeinstallprompt", h);
  }, []);

  async function copiar(txt: string, que: string) {
    try {
      await navigator.clipboard.writeText(txt.replace(/\s/g, ""));
      toast(`${que} copiado`);
    } catch {
      toast("No pude copiar");
    }
  }

  async function compartir() {
    const data = { title: "MaxStats", text: "Prueba MaxStats: análisis de fútbol con probabilidades reales, gratis.", url: location.origin };
    if (navigator.share) {
      await navigator.share(data).catch(() => undefined);
    } else {
      await navigator.clipboard.writeText(location.origin).catch(() => undefined);
      toast("Enlace copiado");
    }
  }

  async function instalar() {
    if (!installEvt) return;
    await installEvt.prompt();
    setInstallEvt(null);
  }

  return (
    <div className="px-5 pb-8">
      <div className="pt-6">
        <h1 className="text-[28px] font-semibold tracking-tight">Más</h1>
        <p className="mt-1 text-sm text-mute">Apoya, comparte y conoce a Max.</p>
      </div>

      <div className="mt-6 space-y-6">
        <section className="anim-up">
          <SectionTitle>Apoya a MaxStats</SectionTitle>
          <div className="relative overflow-hidden rounded-2xl border border-line bg-surface p-5">
            <div className="flex items-center gap-2 text-accent"><Icon name="heart" size={18} /><span className="text-sm font-medium">100% gratis</span></div>
            <p className="mt-3 text-sm leading-relaxed text-ink/80">
              Si te sirve, puedes donar desde <b className="text-ink">{config?.donacion ?? 100} CUP</b>. Nunca es obligatorio.
            </p>
            <div className="mt-4 space-y-2">
              <Dato label="Tarjeta" valor={config?.tarjeta ?? "…"} onCopy={() => config && copiar(config.tarjeta, "Tarjeta")} />
              <Dato label="Confirmación" valor={config?.verificacion ?? "…"} onCopy={() => config && copiar(config.verificacion, "Número")} />
            </div>
          </div>
        </section>

        <section className="anim-up space-y-2.5" style={{ animationDelay: "80ms" }}>
          <SectionTitle>App</SectionTitle>
          {!instalada && (
            <Fila icon="download" titulo="Instalar app" sub={installEvt ? "Añádela a tu pantalla de inicio" : "Menú del navegador → Instalar app"} onClick={instalar} disabled={!installEvt} />
          )}
          <Fila icon="share" titulo="Compartir MaxStats" sub="Invita a tus amigos" onClick={compartir} />
          <Fila icon="shield" titulo="Términos y juego responsable" sub="Lo que debes saber" onClick={onTerminos} />
        </section>

        <section className="anim-up rounded-2xl border border-line bg-surface p-5" style={{ animationDelay: "140ms" }}>
          <div className="flex flex-wrap gap-2">
            <Pill tone="ink"><Icon name="chart" size={12} /> Dixon-Coles</Pill>
            <Pill tone={config?.ia ? "accent" : "mute"}><Icon name="spark" size={12} /> IA {config?.ia ? "activa" : "no configurada"}</Pill>
            {config?.demo && <Pill><Icon name="info" size={12} /> Modo demo</Pill>}
          </div>
          <p className="mt-4 text-[13px] leading-relaxed text-mute">
            Analizo forma, posición, cara a cara y localía para estimar probabilidades. La IA solo explica los números del modelo, nunca los inventa. No soy casa de apuestas y nadie puede garantizar resultados. Juega con conciencia.
          </p>
        </section>

        <p className="text-center text-[11px] text-mute">MaxStats · v1.0</p>
      </div>
    </div>
  );
}

function Dato({ label, valor, onCopy }: { label: string; valor: string; onCopy: () => void }) {
  return (
    <button onClick={onCopy} className="press flex w-full items-center justify-between rounded-xl border border-line bg-surface2 px-4 py-3 text-left">
      <div>
        <div className="text-[10px] uppercase tracking-[0.14em] text-mute">{label}</div>
        <div className="mt-0.5 font-mono text-[15px] tracking-wide">{valor}</div>
      </div>
      <Icon name="copy" size={17} className="text-mute" />
    </button>
  );
}

function Fila({ icon, titulo, sub, onClick, disabled }: { icon: string; titulo: string; sub: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`press flex w-full items-center gap-4 rounded-2xl border border-line bg-surface p-4 text-left ${disabled ? "opacity-60" : "hover:border-ink/30"}`}
    >
      <span className="grid h-10 w-10 place-items-center rounded-full border border-line bg-surface2"><Icon name={icon} size={18} /></span>
      <span className="flex-1">
        <span className="block text-[15px] font-medium">{titulo}</span>
        <span className="block text-xs text-mute">{sub}</span>
      </span>
      <Icon name="chevron" size={16} className="text-mute" />
    </button>
  );
}
