import type { UserLite } from "@/lib/types";

export async function api<T = unknown>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || "Что-то пошло не так");
  }
  return data as T;
}

const AVATAR_TONES = [
  "linear-gradient(180deg, #ff885e 0%, #ff516a 100%)",
  "linear-gradient(180deg, #ffcd6a 0%, #ffa85c 100%)",
  "linear-gradient(180deg, #82b1ff 0%, #665fff 100%)",
  "linear-gradient(180deg, #a0de7e 0%, #54cb68 100%)",
  "linear-gradient(180deg, #53edd6 0%, #28c9b7 100%)",
  "linear-gradient(180deg, #72d5fd 0%, #2a9ef1 100%)",
  "linear-gradient(180deg, #e0a2f3 0%, #d669ed 100%)",
];

export { AVATAR_TONES };

export function avatarTone(id: number) {
  return AVATAR_TONES[Math.abs(id) % AVATAR_TONES.length];
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = Array.from(parts[0])[0] ?? "?";
  const second = parts[1] ? (Array.from(parts[1])[0] ?? "") : "";
  return (first + second).toUpperCase();
}

const timeFmt = new Intl.DateTimeFormat("ru-RU", { hour: "2-digit", minute: "2-digit" });
const weekdayFmt = new Intl.DateTimeFormat("ru-RU", { weekday: "short" });
const dateFmt = new Intl.DateTimeFormat("ru-RU", { day: "2-digit", month: "2-digit", year: "2-digit" });
const dayFmt = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long" });
const dayYearFmt = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", year: "numeric" });

export function fmtTime(iso: string) {
  return timeFmt.format(new Date(iso));
}

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

export function fmtListTime(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  const diffDays = Math.round((startOfDay(now) - startOfDay(d)) / 86_400_000);
  if (diffDays <= 0) return timeFmt.format(d);
  if (diffDays < 7) return weekdayFmt.format(d);
  return dateFmt.format(d);
}

export function fmtDay(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  const diffDays = Math.round((startOfDay(now) - startOfDay(d)) / 86_400_000);
  if (diffDays <= 0) return "Сегодня";
  if (diffDays === 1) return "Вчера";
  return d.getFullYear() === now.getFullYear() ? dayFmt.format(d) : dayYearFmt.format(d);
}

export function dayKey(iso: string) {
  return startOfDay(new Date(iso));
}

export function displayName(peer: UserLite, saved: boolean) {
  return saved ? "Избранное" : peer.name;
}

export function statusText(peer: UserLite, saved: boolean) {
  if (saved) return "заметки для себя";
  if (peer.isBot) return peer.username === "lope" ? "служебный аккаунт" : "демо-контакт";
  if (peer.online) return "в сети";
  const d = new Date(peer.lastSeen);
  const diffDays = Math.round((startOfDay(new Date()) - startOfDay(d)) / 86_400_000);
  if (diffDays <= 0) return `был(а) в ${timeFmt.format(d)}`;
  if (diffDays === 1) return `был(а) вчера в ${timeFmt.format(d)}`;
  return `был(а) ${dateFmt.format(d)}`;
}
