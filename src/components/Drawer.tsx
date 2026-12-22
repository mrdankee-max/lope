"use client";

import { Bookmark, Moon, Settings as SettingsIcon, Sun, User, Users } from "lucide-react";
import type { Me } from "@/lib/types";
import type { Tab } from "@/components/Dock";
import GlassIconButton from "@/components/GlassIconButton";
import Avatar from "@/components/Avatar";

export default function Drawer({
  me,
  dark,
  onClose,
  onTab,
  onSaved,
  onToggleTheme,
}: {
  me: Me;
  dark: boolean;
  onClose: () => void;
  onTab: (t: Tab) => void;
  onSaved: () => void;
  onToggleTheme: () => void;
}) {
  const go = (fn: () => void) => () => {
    fn();
    onClose();
  };
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <aside className="drawer" aria-label="Меню">
        <div className="drawer-head">
          <div className="flex items-start justify-between">
            <Avatar peer={me} size={64} />
            <GlassIconButton
              icon={dark ? <Sun size={20} strokeWidth={1.5} /> : <Moon size={20} strokeWidth={1.5} />}
              aria-label={dark ? "Включить светлую тему" : "Включить тёмную тему"}
              onClick={onToggleTheme}
            />
          </div>
          <div className="flex flex-col">
            <span style={{ fontSize: 17, fontWeight: 500 }}>{me.name}</span>
            <span style={{ fontSize: 14, color: "var(--text-3)" }}>@{me.username}</span>
          </div>
        </div>
        <div className="flex flex-col gap-1 py-2">
          <button className="drawer-item" onClick={go(() => onTab("profile"))}>
            <User size={22} strokeWidth={1.5} />
            Мой профиль
          </button>
          <button className="drawer-item" onClick={go(() => onTab("contacts"))}>
            <Users size={22} strokeWidth={1.5} />
            Контакты
          </button>
          <button className="drawer-item" onClick={go(onSaved)}>
            <Bookmark size={22} strokeWidth={1.5} />
            Избранное
          </button>
          <button className="drawer-item" onClick={go(() => onTab("settings"))}>
            <SettingsIcon size={22} strokeWidth={1.5} />
            Настройки
          </button>
        </div>
      </aside>
    </>
  );
}
