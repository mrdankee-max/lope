"use client";

import { useCallback, useEffect, useState } from "react";

type U = { id: number; username: string; name: string; balance: number; plusUntil: number | null; isBot: boolean };
const fmt = (t: number) => new Date(t).toLocaleDateString("ru-RU");

export default function DevPage() {
  const [key, setKey] = useState("");
  const [draft, setDraft] = useState("");
  const [q, setQ] = useState("");
  const [list, setList] = useState<U[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const [uname, setUname] = useState("");
  const [amt, setAmt] = useState("");
  const [msg, setMsg] = useState("");

  const call = useCallback(async (path: string, init?: RequestInit, k = key) => {
    const r = await fetch(path, { ...init, headers: { "Content-Type": "application/json", "x-admin-key": k }, cache: "no-store" });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || "Ошибка");
    return d;
  }, [key]);

  useEffect(() => { try { setKey(localStorage.getItem("lope:admin") || ""); } catch {} }, []);
  const load = useCallback(async () => {
    if (!key) return;
    try { setList((await call(`/api/admin/users?q=${encodeURIComponent(q)}`)).users); setMsg(""); }
    catch (e) { setMsg(e instanceof Error ? e.message : "Ошибка"); if (e instanceof Error && e.message === "Неверный ключ") { setKey(""); try { localStorage.removeItem("lope:admin"); } catch {} } }
  }, [key, q, call]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  async function patch(id: number, body: Record<string, unknown>, ok: string) {
    try { const d = await call(`/api/admin/users/${id}`, { method: "POST", body: JSON.stringify(body) }); setList((l) => l.map((u) => (u.id === id ? d.user : u))); setMsg(ok); setAmt(""); }
    catch (e) { setMsg(e instanceof Error ? e.message : "Ошибка"); }
  }

  if (!key) {
    return (
      <div className="dev-wrap">
        <img className="auth-logo" src="/brand/logo.webp" width={96} height={96} alt="" />
        <h1 className="dev-title">LOPE Dev</h1>
        <div className="reference-card field-card"><input className="field-input" type="password" placeholder="Ключ разработчика" value={draft} onChange={(e) => setDraft(e.target.value)} /></div>
        {msg ? <p className="note">{msg}</p> : null}
        <button className="dev-btn primary" onClick={() => { try { localStorage.setItem("lope:admin", draft); } catch {} setKey(draft); }}>Войти</button>
      </div>
    );
  }
  return (
    <div className="dev-wrap">
      <div className="dev-head"><img src="/brand/logo.webp" width={44} height={44} alt="" /><h1 className="dev-title">LOPE Dev</h1>
        <a className="dev-link" href="/">Мессенджер</a></div>
      <div className="reference-card field-card"><input className="field-input" placeholder="Поиск по @username или имени" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      {msg ? <p className="note">{msg}</p> : null}
      {list.map((u) => (
        <div className="reference-card dev-user" key={u.id}>
          <button className="setting" type="button" onClick={() => { setOpen(open === u.id ? null : u.id); setUname(u.username); setAmt(""); }}>
            <span className="label">@{u.username}<span className="hint">{u.name}{u.isBot ? " · бот" : ""}</span></span>
            <span className="val">{u.balance} Л{u.plusUntil && u.plusUntil > Date.now() ? " · Plus" : ""}</span>
          </button>
          {open === u.id ? (
            <div className="dev-edit">
              <div className="dev-row"><input className="dev-input" value={uname} onChange={(e) => setUname(e.target.value)} placeholder="Новый юзернейм" autoCapitalize="none" />
                <button className="dev-btn" onClick={() => patch(u.id, { username: uname }, "Юзернейм изменён")}>Выдать</button></div>
              <div className="dev-row"><input className="dev-input" inputMode="numeric" value={amt} onChange={(e) => setAmt(e.target.value.replace(/[^\d-]/g, ""))} placeholder="Лупы" />
                <button className="dev-btn" onClick={() => patch(u.id, { addBalance: Number(amt) }, "Баланс обновлён")}>Начислить</button>
                <button className="dev-btn" onClick={() => patch(u.id, { addBalance: -Math.abs(Number(amt)) }, "Баланс обновлён")}>Списать</button></div>
              <div className="dev-row"><span className="dev-label">Plus {u.plusUntil && u.plusUntil > Date.now() ? `до ${fmt(u.plusUntil)}` : "не активен"}</span></div>
              <div className="dev-row">{[30, 90, 365].map((d) => <button key={d} className="dev-btn" onClick={() => patch(u.id, { plusDays: d }, `Plus +${d} дн.`)}>+{d} дн.</button>)}
                <button className="dev-btn danger" onClick={() => patch(u.id, { plusDays: 0 }, "Plus снят")}>Снять</button></div>
            </div>
          ) : null}
        </div>
      ))}
      <button className="dev-btn" onClick={() => { try { localStorage.removeItem("lope:admin"); } catch {} setKey(""); }}>Выйти из режима разработчика</button>
    </div>
  );
}
