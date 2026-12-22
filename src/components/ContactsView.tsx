"use client";

import Sticker from "./Sticker";
import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import type { UserLite } from "@/lib/types";
import { api, statusText } from "@/lib/client";
import Avatar from "@/components/Avatar";
import { SearchField } from "@/vendor/glisse";

type Props = {
  onOpenUser: (u: UserLite) => void;
  /** Режим выбора для группы */
  selectMode?: boolean;
  selected?: number[];
  onToggle?: (u: UserLite) => void;
};

export default function ContactsView({ onOpenUser, selectMode = false, selected = [], onToggle }: Props) {
  const [q, setQ] = useState("");
  const [users, setUsers] = useState<UserLite[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    const t = setTimeout(
      () => {
        api<{ users: UserLite[] }>(`/api/users?q=${encodeURIComponent(q.trim())}`)
          .then((r) => {
            if (!alive) return;
            setUsers(
              r.users.filter(
                (u) =>
                  !u.isBot &&
                  !/демо/i.test(u.bio || "") &&
                  !["anna_volkova", "maxim_orlov", "daria_sokolova", "lope"].includes(u.username.toLowerCase()),
              ),
            );
            setLoaded(true);
          })
          .catch(() => alive && setLoaded(true));
      },
      q ? 200 : 0,
    );
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [q]);

  const groups: { letter: string; items: UserLite[] }[] = [];
  for (const u of users) {
    const letter = (Array.from(u.name)[0] ?? "#").toUpperCase();
    const g = groups[groups.length - 1];
    if (g && g.letter === letter) g.items.push(u);
    else groups.push({ letter, items: [u] });
  }

  return (
    <>
      <header className="appbar">
        <h1 className="appbar-title m-0 pl-4">{selectMode ? "Участники группы" : "Контакты"}</h1>
      </header>
      <div className="flex flex-none items-center gap-2 px-4 pb-3">
        <SearchField
          className="w-full glass-search"
          size="lg"
          value={q}
          onValueChange={setQ}
          placeholder="Поиск по имени"
          aria-label="Поиск по имени"
        />
      </div>
      <div className="scroll list-pad min-h-0 flex-1">
        {groups.map((g) => (
          <div key={g.letter}>
            <div className="section-label">{g.letter}</div>
            {g.items.map((u) => {
              const isOn = selected.includes(u.id);
              return (
                <button
                  key={u.id}
                  type="button"
                  className={`row contact-row${isOn ? " selected" : ""}`}
                  onClick={() => (selectMode ? onToggle?.(u) : onOpenUser(u))}
                >
                  <Avatar peer={u} size={44} showOnline />
                  <span className="row-body" style={{ gap: 0 }}>
                    <span className="row-name">{u.name}</span>
                    <span className="row-text" style={{ color: u.online ? "var(--accent-text)" : undefined }}>
                      {statusText(u, false)}
                    </span>
                  </span>
                  {selectMode ? (
                    <span className={`pick-dot${isOn ? " on" : ""}`}>
                      {isOn ? <Check size={14} strokeWidth={2.5} color="#fff" /> : null}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        ))}
        {loaded && users.length === 0 ? (
          <div className="empty">
            <Sticker id="007" size={120} />
            <strong>Никого не найдено</strong>
            Попробуйте другое имя или @username
          </div>
        ) : null}
      </div>
    </>
  );
}
