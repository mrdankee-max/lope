"use client";

import { MessageCircle, Settings, User, Users } from "lucide-react";

export type Tab = "chats" | "contacts" | "settings" | "profile";

const ITEMS: { id: Tab; label: string; icon: typeof Users }[] = [
  { id: "contacts", label: "Контакты", icon: Users },
  { id: "chats", label: "Чаты", icon: MessageCircle },
  { id: "settings", label: "Настройки", icon: Settings },
  { id: "profile", label: "Профиль", icon: User },
];

export default function Dock({
  tab,
  onChange,
  unread,
}: {
  tab: Tab;
  onChange: (t: Tab) => void;
  unread: number;
}) {
  return (
    <nav className="dock" data-glass="tabs" aria-label="Разделы">
      {ITEMS.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          className="dock-item"
          style={{ position: "relative" }}
          aria-current={tab === id ? "page" : undefined}
          onClick={() => onChange(id)}
        >
          <Icon size={22} strokeWidth={1.5} />
          <span>{label}</span>
          {id === "chats" && unread > 0 ? (
            <span className="dot">{unread > 99 ? "99+" : unread}</span>
          ) : null}
        </button>
      ))}
    </nav>
  );
}
