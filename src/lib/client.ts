"use client";

export function deviceId(): string {
  let id = localStorage.getItem("ms_dev");
  if (!id) {
    id =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `d-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
    localStorage.setItem("ms_dev", id);
  }
  return id;
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    cache: "no-store",
    headers: { "content-type": "application/json", "x-device-id": deviceId(), ...(init?.headers ?? {}) },
  });
  const j = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) throw new Error(j.error || "Algo salió mal");
  return j as T;
}

const OFFSET_MS = -4 * 3600 * 1000; // UTC-4, igual que el bot

function shifted(utc: string | number): Date {
  const t = typeof utc === "number" ? utc : Date.parse(utc);
  return new Date(t + OFFSET_MS);
}
const p2 = (n: number) => String(n).padStart(2, "0");

export function fmtHora(utc: string): string {
  const d = shifted(utc);
  return `${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}`;
}

export function fmtDia(utc: string): string {
  const d = shifted(utc);
  const n = shifted(Date.now());
  const key = (x: Date) => Date.UTC(x.getUTCFullYear(), x.getUTCMonth(), x.getUTCDate());
  const diff = Math.round((key(d) - key(n)) / 86400000);
  if (diff === 0) return "Hoy";
  if (diff === 1) return "Mañana";
  const dias = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
  return `${dias[d.getUTCDay()]} ${p2(d.getUTCDate())}/${p2(d.getUTCMonth() + 1)}`;
}

export function fmtCuando(utc: string): string {
  return `${fmtDia(utc)} · ${fmtHora(utc)}`;
}
