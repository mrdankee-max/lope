"use client";

import { useRef, useState } from "react";
import { Camera } from "lucide-react";
import type { Me } from "@/lib/types";
import { Button as GlassButton } from "@/vendor/glisse";
import { api } from "@/lib/client";
import Avatar from "@/components/Avatar";

export default function ProfileView({ me, onSaved }: { me: Me; onSaved: (m: Me) => void }) {
  const [name, setName] = useState(me.name);
  const [bio, setBio] = useState(me.bio);
  const [busy, setBusy] = useState(false);
  const [archive, setArchive] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const dirty = name.trim() !== me.name || bio.trim() !== me.bio;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const r = await api<{ me: Me }>("/api/me", {
        method: "PATCH",
        body: JSON.stringify({ name, bio }),
      });
      onSaved(r.me);
      setMsg({ ok: true, text: "Сохранено" });
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : "Не удалось сохранить" });
    } finally {
      setBusy(false);
    }
  }

  async function onAvatarFile(file: File | null) {
    if (!file || !file.type.startsWith("image/")) {
      setMsg({ ok: false, text: "Выберите изображение" });
      return;
    }
    if (file.size > 600_000) {
      setMsg({ ok: false, text: "Файл слишком большой (макс. ~600 КБ)" });
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      const dataUrl = await new Promise<string>((res, rej) => {
        const r = new FileReader();
        r.onload = () => res(String(r.result));
        r.onerror = () => rej(new Error("Не удалось прочитать файл"));
        r.readAsDataURL(file);
      });
      const img = await new Promise<HTMLImageElement>((res, rej) => {
        const i = new Image();
        i.onload = () => res(i);
        i.onerror = () => rej(new Error("Некорректное изображение"));
        i.src = dataUrl;
      });
      const max = 256;
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      canvas.getContext("2d")!.drawImage(img, 0, 0, w, h);
      const out = canvas.toDataURL("image/jpeg", 0.85);
      const r = await api<{ me: Me }>("/api/me", {
        method: "PATCH",
        body: JSON.stringify({ name: me.name, bio: me.bio, avatarUrl: out }),
      });
      onSaved(r.me);
      setMsg({ ok: true, text: "Аватар обновлён" });
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : "Не удалось загрузить" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <header className="appbar">
        <h1 className="appbar-title m-0 pl-4">Профиль</h1>
      </header>
      <div className="scroll list-pad min-h-0 flex-1">
        <div className="profile-top">
          <div className="avatar-edit" onClick={() => fileRef.current?.click()}>
            <Avatar peer={{ id: me.id, name, username: me.username, avatarUrl: me.avatarUrl }} size={96} />
            <span className="avatar-cam"><Camera size={14} strokeWidth={2} /></span>
            <input ref={fileRef} type="file" accept="image/*" onChange={(e) => onAvatarFile(e.target.files?.[0] ?? null)} />
          </div>
          <div className="name">{name || "Без имени"}</div>
          <div className="sub">в сети</div>
        </div>

        <div className="reference-card profile-info">
          <div>@{me.username}<span>Имя пользователя</span></div>
          {me.bio && <div>{me.bio}<span>О себе</span></div>}
        </div>

        <form className="flex flex-col gap-4 px-4" onSubmit={save}>
          <div className="field">
            <label htmlFor="p-name">Имя</label>
            <input
              id="p-name"
              className="input"
              value={name}
              maxLength={40}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="p-bio">О себе</label>
            <textarea
              id="p-bio"
              className="input"
              rows={3}
              maxLength={140}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>
          {msg ? (
            <div className={msg.ok ? "text-[14px]" : "error"} style={msg.ok ? { color: "var(--text-2)" } : undefined}>
              {msg.text}
            </div>
          ) : null}
          <GlassButton className="btn block" variant="filled" type="submit" disabled={busy || !dirty || !name.trim()} loading={busy}>
            Сохранить
          </GlassButton>
        </form>
        <div className="publication-tabs segmented" role="group" aria-label="Публикации">
          <button aria-pressed={!archive} onClick={() => setArchive(false)}>Публикации</button>
          <button aria-pressed={archive} onClick={() => setArchive(true)}>Архив публикаций</button>
        </div>
        <div className="empty publication-empty" key={String(archive)}>
          <strong>{archive ? "Историй пока нет..." : "Публикаций пока нет..."}</strong>
          <span>{archive ? "Загрузите новую историю — она появится здесь." : "Публикуйте фотографии и видео в своём профиле"}</span>
        </div>
      </div>
    </>
  );
}
