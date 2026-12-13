"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export function Crest({ src, name, size = 40 }: { src?: string | null; name: string; size?: number }) {
  const [err, setErr] = useState(false);
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  if (!src || err) {
    return (
      <div
        className="grid shrink-0 place-items-center rounded-full border border-line bg-surface2 font-semibold text-mute"
        style={{ width: size, height: size, fontSize: size * 0.34 }}
      >
        {initials}
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={name}
      width={size}
      height={size}
      loading="lazy"
      onError={() => setErr(true)}
      className="shrink-0 object-contain"
      style={{ width: size, height: size }}
    />
  );
}

export function Ring({
  value,
  size = 92,
  stroke = 6,
  children,
}: {
  value: number;
  size?: number;
  stroke?: number;
  children?: ReactNode;
}) {
  const [v, setV] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setV(Math.max(0, Math.min(100, value))), 80);
    return () => clearTimeout(t);
  }, [value]);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-line)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--color-accent)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v / 100)}
          style={{ transition: "stroke-dashoffset 1.1s cubic-bezier(.2,.8,.2,1)" }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  );
}

export function Bar({ value, accent = false, h = 6 }: { value: number; accent?: boolean; h?: number }) {
  const [w, setW] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setW(Math.max(0, Math.min(100, value))), 60);
    return () => clearTimeout(t);
  }, [value]);
  return (
    <div className="overflow-hidden rounded-full bg-line" style={{ height: h }}>
      <div
        className={`h-full rounded-full ${accent ? "bg-accent" : "bg-ink/70"}`}
        style={{ width: `${w}%`, transition: "width .9s cubic-bezier(.2,.8,.2,1)" }}
      />
    </div>
  );
}

export function Num({ value, dec = 0, suffix = "" }: { value: number; dec?: number; suffix?: string }) {
  const [v, setV] = useState(0);
  const raf = useRef(0);
  useEffect(() => {
    const t0 = performance.now();
    const dur = 900;
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / dur);
      setV(value * (1 - Math.pow(1 - k, 3)));
      if (k < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [value]);
  return (
    <span className="tabular-nums">
      {v.toFixed(dec)}
      {suffix}
    </span>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`skeleton rounded-2xl ${className}`} />;
}

export function Spinner({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className="anim-spin" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <path d="M12 3a9 9 0 1 0 9 9" opacity="0.9" />
    </svg>
  );
}

export function Pill({ children, tone = "mute" }: { children: ReactNode; tone?: "mute" | "accent" | "bad" | "ink" }) {
  const tones = {
    mute: "border-line text-mute",
    accent: "border-accent/40 bg-accent/10 text-accent",
    bad: "border-bad/40 bg-bad/10 text-bad",
    ink: "border-ink/30 text-ink",
  };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium leading-none ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h3 className="text-[11px] font-medium uppercase tracking-[0.14em] text-mute">{children}</h3>
      {right}
    </div>
  );
}

export function ErrorBox({ msg, onRetry }: { msg: string; onRetry?: () => void }) {
  return (
    <div className="anim-up rounded-2xl border border-line bg-surface p-5 text-center">
      <p className="text-sm text-mute">{msg}</p>
      {onRetry && (
        <button onClick={onRetry} className="press mt-4 rounded-full border border-line px-4 py-2 text-sm">
          Reintentar
        </button>
      )}
    </div>
  );
}
