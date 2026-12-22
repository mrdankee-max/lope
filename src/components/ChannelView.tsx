"use client";

import { useState } from "react";
import { ArrowLeft, Megaphone, SendHorizontal } from "lucide-react";
import GlassIconButton from "./GlassIconButton";
import type { LocalChannel } from "@/lib/channels";
import { addPost } from "@/lib/channels";

export default function ChannelView({
  channel,
  onBack,
  onChange,
}: {
  channel: LocalChannel;
  onBack: () => void;
  onChange: (c: LocalChannel) => void;
}) {
  const [text, setText] = useState("");
  const [posts, setPosts] = useState(channel.posts);

  function publish() {
    const t = text.trim();
    if (!t) return;
    const updated = addPost(channel.id, t);
    if (updated) {
      setPosts(updated.posts);
      onChange(updated);
      setText("");
    }
  }

  return (
    <div className="screen-transition flex min-h-0 flex-1 flex-col">
      <header className="appbar settings-bar">
        <GlassIconButton icon={<ArrowLeft size={20} strokeWidth={1.5} />} size={40} aria-label="Назад" onClick={onBack} />
        <div className="min-w-0 text-center">
          <div className="appbar-title m-0 truncate" style={{ fontSize: 17 }}>
            {channel.name}
          </div>
          <div className="text-xs" style={{ color: "var(--text-3)" }}>
            канал · {posts.length} постов
          </div>
        </div>
        <span className="bar-spacer" />
      </header>

      <div className="scroll list-pad min-h-0 flex-1">
        <div className="channel-hero">
          <div className="channel-hero-icon">
            <Megaphone size={28} strokeWidth={1.5} />
          </div>
          <strong>{channel.name}</strong>
          {channel.about ? <span>{channel.about}</span> : <span>Ваш личный канал</span>}
        </div>

        {posts.length === 0 ? (
          <div className="empty">
            <strong>Пока нет постов</strong>
            <span>Напишите первую публикацию ниже</span>
          </div>
        ) : (
          posts.map((p) => (
            <article key={p.id} className="channel-post">
              <div className="channel-post-meta">
                {new Date(p.at).toLocaleString("ru-RU", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
              </div>
              <div className="channel-post-text">{p.text}</div>
            </article>
          ))
        )}
      </div>

      <div className="composer-wrap">
        <div className="composer">
          <div className="composer-box">
            <textarea
              rows={1}
              value={text}
              placeholder="Новый пост…"
              aria-label="Новый пост"
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  publish();
                }
              }}
            />
          </div>
          <GlassIconButton
            className="send"
            icon={<SendHorizontal size={22} strokeWidth={1.5} />}
            accent
            size={42}
            aria-label="Опубликовать"
            onClick={publish}
            disabled={!text.trim()}
          />
        </div>
      </div>
    </div>
  );
}
