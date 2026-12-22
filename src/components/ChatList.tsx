"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Check, CheckCheck, Menu, PenLine, Search } from "lucide-react";
import type { ChatItem, UserLite } from "@/lib/types";
import { api, displayName, fmtListTime } from "@/lib/client";
import Avatar from "@/components/Avatar";
import GlassIconButton from "@/components/GlassIconButton";
import { SearchField } from "@/vendor/glisse";

type Folder = "all" | "unread" | "people";

export default function ChatList({
  meId,
  chats,
  loaded,
  activeId,
  showChecks,
  onOpenChat,
  onOpenUser,
  onMenu,
  onCompose,
}: {
  meId: number;
  chats: ChatItem[];
  loaded: boolean;
  activeId: number | null;
  showChecks: boolean;
  onOpenChat: (c: ChatItem) => void;
  onOpenUser: (u: UserLite) => void;
  onMenu: () => void;
  onCompose: () => void;
}) {
  const [folder, setFolder] = useState<Folder>("all");
  const [searching, setSearching] = useState(false);
  const [q, setQ] = useState("");
  const [found, setFound] = useState<UserLite[]>([]);

  const unreadChats = chats.filter((c) => c.unread > 0).length;

  const visible = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (searching && query) {
      return chats.filter(
        (c) =>
          displayName(c.peer, c.saved).toLowerCase().includes(query) ||
          c.peer.username.includes(query.replace(/^@/, "")) ||
          (c.last?.text.toLowerCase().includes(query) ?? false),
      );
    }
    if (folder === "unread") return chats.filter((c) => c.unread > 0);
    if (folder === "people") return chats.filter((c) => !c.saved && !c.peer.isBot);
    return chats;
  }, [chats, folder, q, searching]);

  useEffect(() => {
    const query = q.trim();
    if (!searching || !query) {
      setFound([]);
      return;
    }
    const t = setTimeout(() => {
      api<{ users: UserLite[] }>(`/api/users?q=${encodeURIComponent(query)}`)
        .then((r) => setFound(r.users))
        .catch(() => setFound([]));
    }, 200);
    return () => clearTimeout(t);
  }, [q, searching]);

  function closeSearch() {
    setSearching(false);
    setQ("");
  }

  return (
    <>
      {searching ? (
        <header className="appbar">
          <GlassIconButton icon={<ArrowLeft size={20} strokeWidth={1.5} />} aria-label="Закрыть поиск" onClick={closeSearch} />
          <div className="min-w-0 flex-1">
            <SearchField
              className="w-full glass-search"
              size="lg"
              autoFocus
              value={q}
              onValueChange={setQ}
              placeholder="Поиск"
              aria-label="Поиск"
            />
          </div>
        </header>
      ) : (
        <header className="appbar">
          <GlassIconButton icon={<Menu size={20} strokeWidth={1.5} />} aria-label="Меню" onClick={onMenu} />
          <h1 className="appbar-title wordmark m-0">LOPE</h1>
          <GlassIconButton icon={<Search size={20} strokeWidth={1.5} />} aria-label="Поиск" onClick={() => setSearching(true)} />
        </header>
      )}

      {!searching ? (
        <div className="folders" role="tablist">
          {(
            [
              ["all", "Все"],
              ["unread", "Непрочитанные"],
              ["people", "Люди"],
            ] as [Folder, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              role="tab"
              className="folder"
              aria-selected={folder === id}
              onClick={() => setFolder(id)}
            >
              {label}
              {id === "unread" && unreadChats > 0 ? <span className="count">{unreadChats}</span> : null}
            </button>
          ))}
        </div>
      ) : null}

      <div className="scroll list-pad min-h-0 flex-1">
        {searching && q.trim() && visible.length > 0 ? <div className="section-label">Чаты</div> : null}
        {visible.map((c) => (
          <ChatRow
            key={c.id}
            chat={c}
            meId={meId}
            active={c.id === activeId}
            showChecks={showChecks}
            onClick={() => {
              onOpenChat(c);
              if (searching) closeSearch();
            }}
          />
        ))}

        {searching && q.trim() ? (
          <>
            <div className="section-label">Люди</div>
            {found.length === 0 ? (
              <div className="empty">Никого не найдено</div>
            ) : (
              found.map((u) => (
                <button
                  key={u.id}
                  className="row"
                  onClick={() => {
                    onOpenUser(u);
                    closeSearch();
                  }}
                >
                  <Avatar peer={u} size={44} />
                  <span className="row-body">
                    <span className="row-name">{u.name}</span>
                    <span className="row-text">@{u.username}</span>
                  </span>
                </button>
              ))
            )}
          </>
        ) : null}

        {!searching && loaded && visible.length === 0 ? (
          <div className="empty">
            <strong>{folder === "unread" ? "Все прочитано" : "Здесь пока пусто"}</strong>
            {folder === "unread" ? "Непрочитанных чатов нет" : "Откройте «Контакты», чтобы начать чат"}
          </div>
        ) : null}
      </div>

      {!searching ? (
        <GlassIconButton className="fab" icon={<PenLine size={24} strokeWidth={1.5} />} accent size={56} aria-label="Новый чат" onClick={onCompose} />
      ) : null}
    </>
  );
}

function ChatRow({
  chat,
  meId,
  active,
  showChecks,
  onClick,
}: {
  chat: ChatItem;
  meId: number;
  active: boolean;
  showChecks: boolean;
  onClick: () => void;
}) {
  const { last, peer, saved } = chat;
  const mine = last?.senderId === meId;
  return (
    <button className={`row${active ? " active" : ""}`} onClick={onClick}>
      <Avatar peer={peer} saved={saved} size={50} showOnline />
      <span className="row-body">
        <span className="row-line">
          <span className="row-name">{displayName(peer, saved)}</span>
          {mine && showChecks && !saved && last ? (
            last.readAt ? (
              <CheckCheck size={16} strokeWidth={1.5} color="var(--accent-text)" />
            ) : (
              <Check size={16} strokeWidth={1.5} color="var(--text-3)" />
            )
          ) : null}
          {last ? (
            <span className={`row-time${chat.unread > 0 ? " unread" : ""}`}>{fmtListTime(last.createdAt)}</span>
          ) : null}
        </span>
        <span className="row-line">
          <span className="row-text">
            {last ? (
              <>
                {mine && !saved ? <span className="who">Вы: </span> : null}
                {last.text}
              </>
            ) : (
              "Сохраняйте здесь сообщения и заметки"
            )}
          </span>
          {chat.unread > 0 ? <span className="badge">{chat.unread}</span> : null}
        </span>
      </span>
    </button>
  );
}
