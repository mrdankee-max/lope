"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, Check, CheckCheck, Copy, Pencil, Reply, SendHorizontal, Smile, Trash2, X } from "lucide-react";
import type { Me, Msg, UserLite } from "@/lib/types";
import type { Settings } from "@/lib/settings";
import GlassIconButton from "@/components/GlassIconButton";
import { Button as GlassButton } from "@/vendor/glisse";
import { api, dayKey, displayName, fmtDay, fmtTime, statusText } from "@/lib/client";
import Avatar from "@/components/Avatar";

const EMOJI = [
  "😀", "😂", "🥹", "😍", "😎", "🤔", "😅", "🙃",
  "😢", "😡", "🥳", "😴", "👍", "👎", "👏", "🙏",
  "🔥", "💯", "❤️", "💔", "🎉", "✨", "👀", "🤝",
  "☕", "🍕", "🌧️", "☀️", "🚀", "📌", "✅", "❌",
];

type MenuState = { msg: Msg; x: number; y: number };

const MENU_W = 216;

export default function ChatView({
  chatId,
  me,
  peerHint,
  savedHint,
  settings,
  onBack,
  onChanged,
}: {
  chatId: number;
  me: Me;
  peerHint: UserLite;
  savedHint: boolean;
  settings: Settings;
  onBack: () => void;
  onChanged: () => void;
}) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [peer, setPeer] = useState<UserLite>(peerHint);
  const [loaded, setLoaded] = useState(false);
  const [text, setText] = useState("");
  const [replyTo, setReplyTo] = useState<Msg | null>(null);
  const [editing, setEditing] = useState<Msg | null>(null);
  const [menu, setMenu] = useState<MenuState | null>(null);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [info, setInfo] = useState(false);
  const [flashId, setFlashId] = useState<number | null>(null);
  const [error, setError] = useState("");

  const scrollRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const stick = useRef(true);
  const sig = useRef("");
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saved = savedHint;

  const load = useCallback(async () => {
    try {
      const r = await api<{ messages: Msg[]; peer: UserLite | null }>(`/api/chats/${chatId}/messages`);
      const next = r.messages.map((m) => `${m.id}:${m.text.length}:${m.editedAt}:${m.readAt}`).join("|");
      if (next !== sig.current) {
        sig.current = next;
        setMsgs(r.messages);
        onChanged();
      }
      if (r.peer) setPeer(r.peer);
      setLoaded(true);
    } catch {
      /* offline, try again on the next tick */
    }
  }, [chatId, onChanged]);

  useEffect(() => {
    load();
    const t = setInterval(load, 2000);
    return () => clearInterval(t);
  }, [load]);

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (stick.current) el.scrollTop = el.scrollHeight;
  }, [msgs, replyTo, editing, emojiOpen]);

  useLayoutEffect(() => {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${Math.min(ta.scrollHeight, 140)}px`;
  }, [text]);

  function onScroll() {
    const el = scrollRef.current;
    if (!el) return;
    stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
  }

  async function send() {
    const t = text.trim();
    if (!t) return;
    setError("");
    try {
      if (editing) {
        await api(`/api/messages/${editing.id}`, { method: "PATCH", body: JSON.stringify({ text: t }) });
        setEditing(null);
        setText("");
      } else {
        const rt = replyTo;
        stick.current = true;
        setText("");
        setReplyTo(null);
        await api(`/api/chats/${chatId}/messages`, {
          method: "POST",
          body: JSON.stringify({ text: t, replyToId: rt?.id ?? null }),
        });
      }
      setEmojiOpen(false);
      await load();
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось отправить");
    }
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && settings.enterSends && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send();
    }
    if (e.key === "Escape") {
      setReplyTo(null);
      if (editing) {
        setEditing(null);
        setText("");
      }
    }
  }

  function openMenu(msg: Msg, x: number, y: number) {
    const own = msg.senderId === me.id;
    const h = (own ? 4 : 2) * 44 + 8;
    setMenu({
      msg,
      x: Math.max(8, Math.min(x, window.innerWidth - MENU_W - 8)),
      y: Math.max(8, Math.min(y, window.innerHeight - h - 8)),
    });
  }

  function startPress(e: React.TouchEvent, msg: Msg) {
    const t = e.touches[0];
    if (pressTimer.current) clearTimeout(pressTimer.current);
    pressTimer.current = setTimeout(() => {
      openMenu(msg, t.clientX, t.clientY);
      navigator.vibrate?.(8);
    }, 450);
  }
  function cancelPress() {
    if (pressTimer.current) clearTimeout(pressTimer.current);
    pressTimer.current = null;
  }

  async function remove(m: Msg) {
    setMenu(null);
    try {
      await api(`/api/messages/${m.id}`, { method: "DELETE" });
      if (editing?.id === m.id) {
        setEditing(null);
        setText("");
      }
      if (replyTo?.id === m.id) setReplyTo(null);
      await load();
      onChanged();
    } catch {
      /* ignore */
    }
  }

  function jumpTo(id: number) {
    const el = document.getElementById(`m-${id}`);
    if (!el) return;
    el.scrollIntoView({ block: "center", behavior: "smooth" });
    setFlashId(id);
    setTimeout(() => setFlashId(null), 900);
  }

  const nameOf = (senderId: number) => (senderId === me.id ? "Вы" : peer.name);
  const title = displayName(peer, saved);
  const status = statusText(peer, saved);

  return (
    <>
      <header className="chat-head">
        <GlassIconButton
          className="min-[900px]:hidden!"
          icon={<ArrowLeft size={20} strokeWidth={1.5} />}
          aria-label="Назад к чатам"
          onClick={onBack}
        />
        <button className="chat-head-title" onClick={() => setInfo(true)}>
          <Avatar peer={peer} saved={saved} size={36} />
          <span className="flex min-w-0 flex-col">
            <span className="name">{title}</span>
            <span className={`status${peer.online && !saved && !peer.isBot ? " online" : ""}`}>{status}</span>
          </span>
        </button>
      </header>

      <div className="msgs scroll" ref={scrollRef} onScroll={onScroll}>
        {loaded && msgs.length === 0 ? (
          <div className="pill-note">
            {saved ? "Сохраняйте здесь сообщения и заметки для себя" : "Напишите первое сообщение"}
          </div>
        ) : null}

        {msgs.map((m, i) => {
          const prev = msgs[i - 1];
          const next = msgs[i + 1];
          const out = m.senderId === me.id;
          const newDay = !prev || dayKey(prev.createdAt) !== dayKey(m.createdAt);
          const close = (a?: Msg, b?: Msg) =>
            !!a &&
            !!b &&
            a.senderId === b.senderId &&
            dayKey(a.createdAt) === dayKey(b.createdAt) &&
            Math.abs(new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()) < 5 * 60_000;
          const cont = close(prev, m);
          const more = close(m, next);
          const rep = m.replyToId ? msgs.find((x) => x.id === m.replyToId) : undefined;

          return (
            <div key={m.id} style={{ display: "contents" }}>
              {newDay ? <div className="day">{fmtDay(m.createdAt)}</div> : null}
              <div
                id={`m-${m.id}`}
                className={`msg ${out ? "out" : "in"}${cont ? " cont" : ""}${more ? " more" : ""}${flashId === m.id ? " flash" : ""}`}
              >
                <div
                  className="bubble"
                  onContextMenu={(e) => {
                    e.preventDefault();
                    openMenu(m, e.clientX, e.clientY);
                  }}
                  onTouchStart={(e) => startPress(e, m)}
                  onTouchMove={cancelPress}
                  onTouchEnd={cancelPress}
                  onTouchCancel={cancelPress}
                >
                  {m.replyToId ? (
                    <button
                      className="reply"
                      onClick={() => rep && jumpTo(rep.id)}
                      style={{ display: "flex" }}
                    >
                      <span className="who">{rep ? nameOf(rep.senderId) : "Сообщение"}</span>
                      <span className="txt">{rep ? rep.text : "Сообщение удалено"}</span>
                    </button>
                  ) : null}
                  {m.text}
                  <span className={`pad${out && !saved && settings.showChecks ? " out" : ""}${m.editedAt ? " edited" : ""}`} />
                  <span className="meta">
                    {m.editedAt ? <span>изм.</span> : null}
                    <span>{fmtTime(m.createdAt)}</span>
                    {out && !saved && settings.showChecks ? (
                      m.readAt ? <CheckCheck size={14} strokeWidth={1.5} /> : <Check size={14} strokeWidth={1.5} />
                    ) : null}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="composer-wrap">
        {replyTo || editing ? (
          <div className="composer-ctx">
            {editing ? <Pencil size={20} strokeWidth={1.5} color="var(--accent-text)" /> : <Reply size={20} strokeWidth={1.5} color="var(--accent-text)" />}
            <span className="bar" />
            <span className="body">
              <span className="who">{editing ? "Редактирование" : nameOf(replyTo!.senderId)}</span>
              <span className="txt">{(editing ?? replyTo)!.text}</span>
            </span>
            <GlassIconButton
              icon={<X size={20} strokeWidth={1.5} />}
              aria-label="Отменить"
              onClick={() => {
                setReplyTo(null);
                if (editing) {
                  setEditing(null);
                  setText("");
                }
              }}
            />
          </div>
        ) : null}

        {emojiOpen ? (
          <div className="emoji-panel">
            {EMOJI.map((e) => (
              <button
                key={e}
                aria-label={`Вставить ${e}`}
                onClick={() => {
                  setText((t) => t + e);
                  taRef.current?.focus();
                }}
              >
                {e}
              </button>
            ))}
          </div>
        ) : null}

        {error ? <div className="error mb-2 px-4">{error}</div> : null}

        <div className="composer">
          <div className="composer-box">
            <GlassIconButton
              icon={<Smile size={22} strokeWidth={1.5} />}
              aria-label="Эмодзи"
              aria-pressed={emojiOpen}
              onClick={() => setEmojiOpen((v) => !v)}
              style={emojiOpen ? { color: "var(--accent-text)" } : undefined}
            />
            <textarea
              ref={taRef}
              rows={1}
              value={text}
              placeholder="Сообщение"
              aria-label="Сообщение"
              onChange={(e) => setText(e.target.value)}
              onKeyDown={onKeyDown}
            />
          </div>
          <GlassIconButton
            className="send"
            icon={editing ? <Check size={22} strokeWidth={1.5} /> : <SendHorizontal size={22} strokeWidth={1.5} />}
            accent
            aria-label={editing ? "Сохранить" : "Отправить"}
            disabled={!text.trim()}
            onClick={send}
            size={42}
          />
        </div>
      </div>

      {menu ? (
        <>
          <div
            className="scrim clear"
            onClick={() => setMenu(null)}
            onContextMenu={(e) => {
              e.preventDefault();
              setMenu(null);
            }}
          />
          <div className="ctx-menu" style={{ left: menu.x, top: menu.y }} role="menu">
            <button
              role="menuitem"
              onClick={() => {
                setReplyTo(menu.msg);
                setEditing(null);
                setMenu(null);
                taRef.current?.focus();
              }}
            >
              <Reply size={18} strokeWidth={1.5} />
              Ответить
            </button>
            <button
              role="menuitem"
              onClick={() => {
                navigator.clipboard?.writeText(menu.msg.text).catch(() => {});
                setMenu(null);
              }}
            >
              <Copy size={18} strokeWidth={1.5} />
              Копировать
            </button>
            {menu.msg.senderId === me.id ? (
              <>
                <button
                  role="menuitem"
                  onClick={() => {
                    setEditing(menu.msg);
                    setReplyTo(null);
                    setText(menu.msg.text);
                    setMenu(null);
                    taRef.current?.focus();
                  }}
                >
                  <Pencil size={18} strokeWidth={1.5} />
                  Изменить
                </button>
                <button role="menuitem" className="danger" onClick={() => remove(menu.msg)}>
                  <Trash2 size={18} strokeWidth={1.5} />
                  Удалить
                </button>
              </>
            ) : null}
          </div>
        </>
      ) : null}

      {info ? (
        <>
          <div className="scrim" onClick={() => setInfo(false)} />
          <div className="sheet" role="dialog" aria-label="Информация">
            <div className="profile-top" style={{ paddingTop: 0 }}>
              <Avatar peer={peer} saved={saved} size={96} />
              <div className="name">{title}</div>
              <div className="sub">{status}</div>
            </div>
            <div className="flex flex-col gap-4 pb-4">
              {!saved ? (
                <div className="px-2">
                  <div style={{ fontSize: 13, color: "var(--text-3)" }}>Имя пользователя</div>
                  <div style={{ fontSize: 16 }}>@{peer.username}</div>
                </div>
              ) : null}
              {peer.bio && !saved ? (
                <div className="px-2">
                  <div style={{ fontSize: 13, color: "var(--text-3)" }}>О себе</div>
                  <div style={{ fontSize: 16 }}>{peer.bio}</div>
                </div>
              ) : null}
            </div>
            <GlassButton className="btn quiet block" onClick={() => setInfo(false)}>
              Закрыть
            </GlassButton>
          </div>
        </>
      ) : null}
    </>
  );
}
