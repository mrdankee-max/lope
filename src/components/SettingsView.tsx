"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft, AtSign, Battery, Cake, Camera, Megaphone, UserPlus, ChevronRight, Bell, Database, Folder, Gift, Globe, HelpCircle, Laptop, Lightbulb, Lock,
  MessageCircle, MessageCircleMore, MoreVertical, ShieldCheck, Star, Store, Sparkles, UserRound, LogOut, Check,
} from "lucide-react";
import type { Settings } from "@/lib/settings";
import type { Me } from "@/lib/types";
import { Button, Sheet, Switch } from "@/vendor/glisse";
import { api } from "@/lib/client";
import Avatar from "@/components/Avatar";
import AvatarEditor from "@/components/AvatarEditor";
import Sticker from "@/components/Sticker";
import GlassIconButton from "@/components/GlassIconButton";
import BirthdayPicker from "@/components/BirthdayPicker";

type Item = { id: string; label: string; hint?: string; on?: boolean; opts?: string[]; value?: string; go?: string; danger?: boolean };
type Sec = { title?: string; note?: string; items: Item[] };
const ALL = ["Все", "Мои контакты", "Никто"];
const sw = (id: string, label: string, on = true, hint?: string): Item => ({ id, label, hint, on });
const PAGES: Record<string, { title: string; secs: Sec[]; text?: string }> = {
  privacy: { title: "Конфиденциальность", secs: [
    { title: "Безопасность", items: [{ id: "a", label: "Облачный пароль", value: "Выкл." }, { id: "b", label: "Автоудаление сообщений", value: "Выкл." }, { id: "c", label: "Код-пароль", value: "Выкл." }, { id: "d", label: "Устройства", go: "devices" }] },
    { title: "Конфиденциальность", items: ["Номер телефона", "Время захода", "Фотографии профиля", "Пересылка сообщений", "Звонки"].map((l, i) => ({ id: "v" + i, label: l, opts: ALL, value: "Все" })) },
    { title: "Контакты", items: [sw("s1", "Синхронизировать контакты"), sw("s2", "Подсказка людей при поиске")] }] },
  notif: { title: "Уведомления и звуки", secs: [
    { title: "Показывать уведомления", items: [sw("n0", "Все аккаунты")] },
    { title: "Уведомления из чатов", items: [sw("n1", "Личные чаты"), sw("n2", "Группы"), sw("n3", "Каналы"), sw("n4", "Реакции", false)] },
    { title: "Звонки", items: [{ id: "n5", label: "Вибросигнал", opts: ["По умолчанию", "Короткий", "Выкл."], value: "По умолчанию" }, { id: "n6", label: "Рингтон", opts: ["По умолчанию", "Эхо", "Капля"], value: "По умолчанию" }] },
    { title: "Другое", items: [sw("n7", "Всплывающие окна"), sw("n8", "Контакт присоединился к LOPE"), sw("n9", "Закреплённые сообщения")] }] },
  data: { title: "Данные и память", secs: [
    { title: "Использование сети и кэша", items: [{ id: "u1", label: "Использование памяти", value: "1,07 ГБ" }, { id: "u2", label: "Использование трафика", value: "1,61 ГБ" }] },
    { title: "Автозагрузка медиа", items: [sw("d1", "Через мобильную сеть", true, "Фото, видео (10 МБ), файлы (1 МБ)"), sw("d2", "Через сети Wi‑Fi", true, "Фото, видео (15 МБ), файлы (3 МБ)"), sw("d3", "В роуминге", true, "Фото")] },
    { title: "Сохранять в галерею", items: [sw("g1", "Личные чаты", false), sw("g2", "Группы", false), sw("g3", "Каналы", false)] },
    { items: [{ id: "r", label: "Сбросить настройки", danger: true }] }] },
  folders: { title: "Папки с чатами", secs: [{ title: "Новая папка", items: [{ id: "f1", label: "Добавить чаты", hint: "Выберите чаты, которые нужно показывать в папке" }, { id: "f2", label: "Добавить исключения", hint: "Чаты, которые не нужно показывать" }] }] },
  devices: { title: "Устройства", secs: [
    { title: "Это устройство", items: [{ id: "x1", label: "LOPE для Android", hint: "в сети" }, { id: "x2", label: "Завершить все другие сеансы", danger: true }] },
    { title: "Активные сеансы", items: [{ id: "x3", label: "Других сеансов нет" }] }] },
  power: { title: "Энергосбережение", secs: [
    { items: [sw("e0", "Режим энергосбережения", false, "Автоматически при заряде менее 10%")] },
    { title: "Параметры энергосбережения", items: [sw("e1", "Анимации в чатах"), sw("e2", "Автозапуск видео"), sw("e3", "Автозапуск GIF"), sw("e4", "Движение частиц"), sw("e5", "Плавные переходы")] }] },
  lang: { title: "Язык", secs: [{ items: ["Русский", "English", "Українська", "Қазақша", "Беларуская"].map((l) => ({ id: "l" + l, label: l, hint: l === "Русский" ? "Русский" : undefined })) }] },
  biz: { title: "Для бизнеса", secs: [], text: "Бизнес-функции появятся позже." },
  faq: { title: "Вопросы о LOPE", secs: [], text: "LOPE — мессенджер для личных разговоров. Раздел с ответами на частые вопросы скоро появится." },
  feat: { title: "Возможности LOPE", secs: [], text: "Личные чаты, контакты, профиль и стеклянный интерфейс. Группы и каналы на подходе." },
  policy: { title: "Политика конфиденциальности", secs: [], text: "Мы храним только данные, нужные для работы аккаунта и переписки." },
};
type Wallet = { balance: number; plus: boolean; plusUntil: number | null; nextBonusAt: number | null; bonus: number; priceRub: number };
const dateRu = (t: number) => new Date(t).toLocaleDateString("ru-RU");
const STK: Record<string, string> = { privacy: "028", notif: "039", data: "031", folders: "034", devices: "032", power: "025", lang: "036", biz: "030", faq: "017", feat: "021", policy: "016", gift: "024" };
const left = (t: number) => { const m = Math.max(1, Math.round((t - Date.now()) / 60000)); return m >= 60 ? `${Math.floor(m / 60)} ч ${m % 60} мин` : `${m} мин`; };
type Row = [string, string, string, string, typeof Lock];
const MAIN: { title?: string; rows: Row[] }[] = [
  { rows: [
    ["chats", "Настройки чатов", "Тема, размер текста, отправка", "orange", MessageCircle],
    ["privacy", "Конфиденциальность", "Время захода, устройства, ключи доступа", "green", Lock],
    ["notif", "Уведомления", "Звуки, звонки, счётчик сообщений", "red", Bell],
    ["data", "Данные и память", "Настройки загрузки медиафайлов", "blue", Database],
    ["folders", "Папки с чатами", "Сортировка чатов по папкам", "blue", Folder],
    ["devices", "Устройства", "Управление активными сеансами", "teal", Laptop],
    ["power", "Энергосбережение", "Экономия энергии при низком заряде", "orange", Battery],
    ["lang", "Язык", "Русский", "purple", Globe]] },
  { rows: [["premium", "LOPE Plus", "Значок и двойной бонус", "purple", Star], ["stars", "Лупы", "Кошелёк и ежедневный бонус", "orange", Sparkles], ["gift", "Отправить Лупы", "Подарок другу", "red", Gift], ["biz", "Для бизнеса", "", "blue", Store]] },
  { title: "Помощь", rows: [["ask", "Задать вопрос", "", "orange", MessageCircleMore], ["faq", "Вопросы о LOPE", "", "blue", HelpCircle], ["feat", "Возможности LOPE", "", "purple", Lightbulb], ["policy", "Политика конфиденциальности", "", "green", ShieldCheck]] },
];
const Chip = ({ c, children }: { c: string; children: ReactNode }) => <span className={`icon-chip c-${c}`}>{children}</span>;

export default function SettingsView({ me, settings, update, onProfile, onLogout, onSaved, onCreateChannel }: {
  me: Me; onSaved: (m: Me) => void; settings: Settings; update: (p: Partial<Settings>) => void; onProfile: () => void; onLogout: () => void; onCreateChannel?: () => void;
}) {
  const [page, setPage] = useState<string | null>(null);
  const [more, setMore] = useState(false);
  const [ask, setAsk] = useState(false);
  const [toast, setToast] = useState("");
  const [st, setSt] = useState<Record<string, string | boolean>>({});
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [bio, setBio] = useState("");
  const [busy, setBusy] = useState(false);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [giftTo, setGiftTo] = useState("");
  const [giftAmt, setGiftAmt] = useState("");
  const [bdaySheet, setBdaySheet] = useState(false);
  const [bday, setBday] = useState("");
  const [folders, setFolders] = useState<{ id: string; name: string }[]>([]);
  const [folderName, setFolderName] = useState("");
  useEffect(() => { api<Wallet>("/api/wallet").then(setWallet).catch(() => {}); try { setSt(JSON.parse(localStorage.getItem("lope:toggles") || "{}")); } catch {} try { setFolders(JSON.parse(localStorage.getItem("lope:folders") || "[]")); } catch {} }, []);
  const putSt = (n: Record<string, string | boolean>) => { setSt(n); try { localStorage.setItem("lope:toggles", JSON.stringify(n)); } catch {} };
  async function act<T>(fn: () => Promise<T>, ok: string, then?: (r: T) => void) {
    setBusy(true);
    try { const r = await fn(); then?.(r); say(ok); } catch (e) { say(e instanceof Error ? e.message : "Не получилось"); } finally { setBusy(false); }
  }
  const claim = () => act(() => api<Wallet>("/api/wallet/bonus", { method: "POST" }), `+${wallet?.bonus ?? 25} Лупов`, setWallet);
  const buyPlus = async () => {
    setBusy(true);
    try { const r = await api<{ url?: string }>("/api/plus/checkout", { method: "POST" }); if (r.url) window.location.href = r.url; }
    catch (e) { say(e instanceof Error ? e.message : "Не получилось"); } finally { setBusy(false); }
  };
  const sendGift = () => act(() => api<Wallet>("/api/wallet/send", { method: "POST", body: JSON.stringify({ username: giftTo, amount: Number(giftAmt) }) }), "Лупы отправлены", (w) => { setWallet(w); setGiftAmt(""); });
  const saveBday = () => act(() => api<{ me: Me }>("/api/me", { method: "PATCH", body: JSON.stringify({ name: me.name, bio: me.bio, birthday: bday }) }), bday ? "Дата сохранена" : "Дата удалена", (r) => { onSaved(r.me); setBdaySheet(false); });
  const bdayText = me.birthday ? new Date(me.birthday + "T12:00:00").toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" }) : "Указать день рождения";
  const fullName = [first.trim(), last.trim()].filter(Boolean).join(" ");
  const dirty = fullName !== me.name || bio.trim() !== me.bio;
  const openAccount = () => { const [f, ...r] = me.name.split(" "); setFirst(f ?? ""); setLast(r.join(" ")); setBio(me.bio); setPage("account"); };
  const fileRef = useRef<HTMLInputElement>(null);
  const [editSrc, setEditSrc] = useState<string | null>(null);
  async function onAvatarFile(file: File | null) {
    if (!file || !file.type.startsWith("image/")) return say("Выберите изображение");
    if (file.size > 8_000_000) return say("Файл слишком большой");
    const dataUrl = await new Promise<string>((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(String(r.result));
      r.onerror = () => rej(new Error("Не удалось прочитать файл"));
      r.readAsDataURL(file);
    });
    setEditSrc(dataUrl);
    if (fileRef.current) fileRef.current.value = "";
  }
  async function saveAvatar(out: string) {
    setEditSrc(null);
    await act(
      () => api<{ me: Me }>("/api/me", { method: "PATCH", body: JSON.stringify({ name: me.name, bio: me.bio, avatarUrl: out }) }),
      "Аватар обновлён",
      (r) => onSaved(r.me),
    );
  }

  async function save() {
    if (!fullName) return say("Введите имя");
    if (fullName.length > 40) return say("Имя: не больше 40 символов");
    setBusy(true);
    try { const r = await api<{ me: Me }>("/api/me", { method: "PATCH", body: JSON.stringify({ name: fullName, bio: bio.trim() }) }); onSaved(r.me); say("Сохранено"); }
    catch (e) { say(e instanceof Error ? e.message : "Не удалось сохранить"); }
    finally { setBusy(false); }
  }
  const say = (t: string) => { setMore(false); setToast(t); setTimeout(() => setToast(""), 2000); };
  const open = (id: string) => (id === "ask" ? setAsk(true) : setPage(id));
  const themes: [Settings["theme"], string][] = [["system", "Системная"], ["light", "Светлая"], ["dark", "Тёмная"]];

  function tap(i: Item) {
    if (i.go) return setPage(i.go);
    if (i.opts) { const cur = (st[i.id] as string) ?? i.value!; return putSt({ ...st, [i.id]: i.opts[(i.opts.indexOf(cur) + 1) % i.opts.length] }); }
    if (i.on !== undefined) return putSt({ ...st, [i.id]: !((st[i.id] as boolean) ?? i.on) });
    if (i.id === "f1" || i.id === "f2") return say(folderName.trim() ? "Сначала сохраните папку" : "Сначала создайте папку ниже");
    if (i.danger && i.id === "r") { putSt({}); say("Настройки сброшены"); return; }
    if (i.danger) return say("Готово");
    say("Готово");
  }
  function addFolder() {
    const name = folderName.trim();
    if (!name) return say("Введите название папки");
    const next = [...folders, { id: String(Date.now()), name }];
    setFolders(next);
    setFolderName("");
    try { localStorage.setItem("lope:folders", JSON.stringify(next)); } catch {}
    say(`Папка «${name}» создана`);
  }
  function removeFolder(id: string) {
    const next = folders.filter((f) => f.id !== id);
    setFolders(next);
    try { localStorage.setItem("lope:folders", JSON.stringify(next)); } catch {}
    say("Папка удалена");
  }
  const itemRow = (i: Item) => {
    const isSw = i.on !== undefined;
    const val = (st[i.id] as string) ?? i.value;
    const on = (st[i.id] as boolean) ?? i.on;
    if (isSw) {
      return (
        <div key={i.id} className="setting">
          <span className="label">{i.label}{i.hint ? <span className="hint">{i.hint}</span> : null}</span>
          <Switch
            checked={!!on}
            onCheckedChange={(v) => putSt({ ...st, [i.id]: v })}
            aria-label={i.label}
          />
        </div>
      );
    }
    return (
      <button key={i.id} className={`setting${i.danger ? " danger" : ""}`} type="button" onClick={() => tap(i)}>
        <span className="label">{i.label}{i.hint ? <span className="hint">{i.hint}</span> : null}</span>
        {val ? <span className="val">{val}</span> : i.go ? <ChevronRight className="chev" size={18} strokeWidth={1.5} /> : null}
      </button>
    );
  };

  const bdayEl = (
      <Sheet open={bdaySheet} onOpenChange={setBdaySheet} title="День рождения" closeButton>
        <BirthdayPicker
          value={bday}
          onChange={setBday}
          busy={busy}
          onSave={saveBday}
          onClear={() => { setBday(""); act(() => api<{ me: Me }>("/api/me", { method: "PATCH", body: JSON.stringify({ name: me.name, bio: me.bio, birthday: "" }) }), "Дата удалена", (r) => { onSaved(r.me); setBdaySheet(false); }); }}
        />
      </Sheet>
  );

  if (page) {
    const P = PAGES[page] ?? { title: "", secs: [] };
    const title = ({ account: "Аккаунт", chats: "Настройки чатов", premium: "LOPE Plus", stars: "Лупы", gift: "Отправить Лупы" } as Record<string, string>)[page] ?? P.title;
    return (
      <>
        <header className="appbar settings-bar">
          <GlassIconButton icon={<ArrowLeft size={20} strokeWidth={1.5} />} size={40} aria-label="Назад" onClick={() => setPage(null)} />
          <h1 className="appbar-title m-0">{title}</h1>
          {page === "account" && dirty ? <Button variant="glass" onClick={save} disabled={busy} style={{ height: 40, padding: "0 16px", fontSize: 15 }}>Сохранить</Button> : <span className="bar-spacer" />}
        </header>
        <div className="scroll list-pad min-h-0 flex-1 subpage" key={page}>
          {page === "account" ? (
            <>
              <div className="settings-head" style={{ paddingBottom: 8 }}>
                <div className="avatar-edit" onClick={() => fileRef.current?.click()}>
                  <Avatar peer={{ id: me.id, name: me.name, username: me.username, avatarUrl: me.avatarUrl }} size={96} />
                  <span className="avatar-cam"><Camera size={14} strokeWidth={2} /></span>
                  <input ref={fileRef} type="file" accept="image/*" onChange={(e) => onAvatarFile(e.target.files?.[0] ?? null)} />
                </div>
                <div className="sh-name">{me.name}</div>
                <div className="sh-sub">@{me.username}</div>
              </div>
              <div className="reference-card field-card">
                <div className="section-label">Ваше имя</div>
                <input className="field-input" placeholder="Имя" value={first} maxLength={24} onChange={(e) => setFirst(e.target.value)} />
                <div className="field-sep" />
                <input className="field-input" placeholder="Фамилия" value={last} maxLength={16} onChange={(e) => setLast(e.target.value)} />
              </div>
              <div className="reference-card field-card bio-row">
                <input className="field-input" placeholder="О себе" value={bio} maxLength={140} onChange={(e) => setBio(e.target.value)} />
                <span className="count">{140 - bio.length}</span>
              </div>
              <p className="note">Напишите немного о себе.</p>
              <div className="reference-card">
                <div className="section-label">Информация о Вас</div>
                <button className="setting" type="button" onClick={() => say("Имя пользователя нельзя изменить")}><Chip c="orange"><AtSign size={16} strokeWidth={1.5} /></Chip><span className="label">@{me.username}<span className="hint">Имя пользователя</span></span></button>
                <button className="setting" type="button" onClick={() => { setBday(me.birthday ?? ""); setBdaySheet(true); }}><Chip c="blue"><Cake size={16} strokeWidth={1.5} /></Chip><span className="label">{bdayText}</span></button>
              </div>
              <p className="note">Ваш день рождения смогут видеть только контакты. <button type="button" className="link" onClick={() => { setBday(me.birthday ?? ""); setBdaySheet(true); }}>Изменить ›</button></p>
              <div className="reference-card">
                <button className="setting" type="button" onClick={() => { onCreateChannel?.(); if (!onCreateChannel) say("Откройте Чаты → Создать → Канал"); }}><Chip c="orange"><Megaphone size={16} strokeWidth={1.5} /></Chip><span className="label">Личный канал</span><span className="act">Добавить</span></button>
                <button className="setting" type="button" onClick={() => say("Подключите бота в разделе Для бизнеса")}><Chip c="purple"><Sparkles size={16} strokeWidth={1.5} /></Chip><span className="label">Автоматизация чатов <span className="badge-new">NEW</span></span></button>
              </div>
              <p className="note">Подключите бота, который будет отвечать на сообщения от Вашего имени.</p>
              <div className="reference-card">
                <button className="setting accent-row" type="button" onClick={() => say("Сейчас доступен один аккаунт")}><UserPlus size={22} strokeWidth={1.5} color="var(--accent-text)" /><span className="label">Добавить аккаунт</span></button>
                <button className="setting" type="button" onClick={() => { /* current account */ }}><Avatar peer={{ id: me.id, name: me.name, username: me.username, avatarUrl: me.avatarUrl }} size={28} /><span className="label">{me.name}</span><Check size={18} strokeWidth={1.8} color="var(--accent-text)" /></button>
              </div>
              <p className="note">Несколько аккаунтов появятся позже.</p>
              <div className="reference-card">
                <button className="setting danger accent-row" type="button" onClick={onLogout}><LogOut size={22} strokeWidth={1.5} /><span className="label">Выход</span></button>
              </div>
            </>
          ) : page === "stars" ? (
            <>
              <div className="hero"><img src="/brand/coin.webp" width={120} height={120} alt="" /><div className="hero-num">{wallet ? wallet.balance : "…"}</div><div className="hero-sub">Лупы · ваш баланс</div></div>
              <div className="reference-card">
                <button className="setting" type="button" disabled={busy || !!wallet?.nextBonusAt} onClick={claim}><Chip c="orange"><Gift size={16} strokeWidth={1.5} /></Chip><span className="label">Ежедневный бонус<span className="hint">{wallet?.nextBonusAt ? `Следующий через ${left(wallet.nextBonusAt)}` : `+${wallet?.bonus ?? 25} Лупов, забрать сейчас`}</span></span></button>
                <button className="setting" type="button" onClick={() => setPage("gift")}><Chip c="red"><Sparkles size={16} strokeWidth={1.5} /></Chip><span className="label">Отправить Лупы<span className="hint">Подарок другу по @username</span></span><ChevronRight className="chev" size={18} strokeWidth={1.5} /></button>
                <button className="setting" type="button" onClick={() => setPage("premium")}><Chip c="purple"><Star size={16} strokeWidth={1.5} /></Chip><span className="label">LOPE Plus<span className="hint">{wallet?.plus ? `Активен до ${dateRu(wallet.plusUntil!)}` : `${wallet?.priceRub ?? 199} ₽ в месяц`}</span></span><ChevronRight className="chev" size={18} strokeWidth={1.5} /></button>
              </div>
              <p className="note">Лупы — внутренняя валюта LOPE. Их можно дарить друзьям. Каждый день доступен бонус.</p>
            </>
          ) : page === "premium" ? (
            <>
              <div className="hero"><img src="/brand/logo.webp" width={150} height={150} alt="" /><div className="hero-num sm">LOPE Plus</div><div className="hero-sub">Больше возможностей для вашего аккаунта</div></div>
              <div className="reference-card">
                <div className="setting"><Chip c="purple"><Star size={16} strokeWidth={1.5} /></Chip><span className="label">Значок Plus<span className="hint">Рядом с вашим именем</span></span></div>
                <div className="setting"><Chip c="orange"><Gift size={16} strokeWidth={1.5} /></Chip><span className="label">Двойной бонус<span className="hint">50 Лупов вместо 25 каждый день</span></span></div>
              </div>
              <div className="px-4"><Button variant="filled" disabled={busy || !!wallet?.plus} onClick={buyPlus} style={{ width: "100%" }}>{wallet?.plus ? `Plus активен до ${dateRu(wallet.plusUntil!)}` : `Оформить за ${wallet?.priceRub ?? 199} ₽ в месяц`}</Button></div>
              <p className="note center">Стоимость: {wallet?.priceRub ?? 199} ₽ в месяц</p>
            </>
          ) : page === "gift" ? (
            <>
              <div className="page-sticker"><Sticker id="024" size={120} /></div>
              <div className="reference-card field-card">
                <div className="section-label">Кому</div>
                <input className="field-input" placeholder="@username" autoCapitalize="none" value={giftTo} onChange={(e) => setGiftTo(e.target.value)} />
                <div className="field-sep" />
                <input className="field-input" placeholder="Сколько Лупов" inputMode="numeric" value={giftAmt} onChange={(e) => setGiftAmt(e.target.value.replace(/\D/g, "").slice(0, 6))} />
              </div>
              <p className="note">Ваш баланс: {wallet ? wallet.balance : "…"} Лупов</p>
              <div className="px-4"><Button variant="filled" disabled={busy || !giftTo.trim() || !giftAmt} onClick={sendGift} style={{ width: "100%" }}>Отправить</Button></div>
            </>
          ) : page === "chats" ? (
            <>
              <div className="reference-card">
                <div className="section-label">Оформление</div>
                <div className="px-4"><div className="segmented" role="group" aria-label="Тема">
                  {themes.map(([id, label]) => <button key={id} aria-pressed={settings.theme === id} onClick={() => update({ theme: id })}>{label}</button>)}
                </div></div>
                <div className="setting mt-2 flex-col items-stretch! gap-2!">
                  <div className="flex items-center justify-between"><span className="label">Размер текста в чатах</span><span className="tnum text-[15px]" style={{ color: "var(--text-3)" }}>{settings.textSize}</span></div>
                  <div className="glass-slider" data-glass="slider"><input type="range" min={12} max={22} step={1} value={settings.textSize} aria-label="Размер текста в чатах" onChange={(e) => update({ textSize: Number(e.target.value) })} /></div>
                  <div className="mt-2 rounded-2xl px-4 py-2" style={{ background: "var(--chat-bg)", fontSize: settings.textSize }}><div className="inline-block max-w-[80%] rounded-2xl px-3 py-2" style={{ background: "var(--bubble-in)" }}>Так выглядят сообщения</div></div>
                </div>
              </div>
              <div className="reference-card">
                <div className="section-label">Чаты</div>
                <div className="setting"><span className="label">Отправка по Enter<span className="hint">Shift + Enter переносит строку</span></span>
                  <Switch checked={settings.enterSends} onCheckedChange={(v) => update({ enterSends: v })} aria-label="Отправка по Enter" /></div>
                <div className="setting"><span className="label">Отметки о прочтении<span className="hint">Галочки рядом со временем</span></span>
                  <Switch checked={settings.showChecks} onCheckedChange={(v) => update({ showChecks: v })} aria-label="Отметки о прочтении" /></div>
              </div>
            </>
          ) : page === "folders" ? (
            <>
              <div className="page-sticker"><Sticker id="034" size={110} /></div>
              <div className="reference-card field-card">
                <div className="section-label">Новая папка</div>
                <input className="field-input" placeholder="Название папки" value={folderName} maxLength={32} onChange={(e) => setFolderName(e.target.value)} />
              </div>
              <div className="px-4" style={{ marginBottom: 12 }}>
                <Button variant="filled" onClick={addFolder} style={{ width: "100%" }}>Создать папку</Button>
              </div>
              {folders.length > 0 ? (
                <div className="reference-card">
                  <div className="section-label">Ваши папки</div>
                  {folders.map((f) => (
                    <button key={f.id} className="setting" type="button" onClick={() => removeFolder(f.id)}>
                      <span className="label">{f.name}<span className="hint">Нажмите, чтобы удалить</span></span>
                      <ChevronRight className="chev" size={18} strokeWidth={1.5} />
                    </button>
                  ))}
                </div>
              ) : (
                <p className="note">Папок пока нет. Создайте первую — чаты можно будет распределить позже.</p>
              )}
            </>
          ) : P.text ? (
            <div className="empty no-chats">{STK[page] ? <Sticker id={STK[page]} size={140} /> : null}<span>{P.text}</span></div>
          ) : (
            P.secs.map((s, k) => (
              <div key={k}>{k === 0 && STK[page] ? <div className="page-sticker"><Sticker id={STK[page]} size={110} /></div> : null}
                <div className="reference-card">
                  {s.title ? <div className="section-label">{s.title}</div> : null}
                  {page === "lang"
                    ? s.items.map((i) => (
                        <button key={i.id} className="setting" type="button" onClick={() => (i.label === "Русский" ? say("Русский уже выбран") : say("Этот язык появится позже"))}>
                          <span className="label">{i.label}</span>{i.label === "Русский" ? <Check size={18} strokeWidth={1.8} color="var(--accent-text)" /> : null}
                        </button>))
                    : s.items.map(itemRow)}
                </div>
                {s.note ? <p className="note">{s.note}</p> : null}
              </div>
            ))
          )}
        </div>
        {bdayEl}
        {editSrc ? <AvatarEditor src={editSrc} onCancel={() => setEditSrc(null)} onSave={saveAvatar} /> : null}
        {toast ? <div className="toast">{toast}</div> : null}
      </>
    );
  }

  return (
    <>
      <header className="appbar settings-bar">
        <span className="bar-spacer" />
        <h1 className="appbar-title m-0">Настройки</h1>
        <GlassIconButton icon={<MoreVertical size={20} strokeWidth={1.5} />} size={40} aria-label="Ещё" onClick={() => setMore(true)} />
      </header>
      <div className="scroll list-pad min-h-0 flex-1">
        <div className="settings-head"><Avatar peer={{ id: me.id, name: me.name, username: me.username, avatarUrl: me.avatarUrl }} size={84} /><div className="sh-name">{me.name}{wallet?.plus ? <span className="plus-badge">Plus</span> : null}</div><div className="sh-sub">@{me.username}</div></div>
        <div className="reference-card account-card">
          <div className="section-label">Аккаунты</div>
          <button className="setting" type="button" onClick={openAccount}><Chip c="blue"><UserRound size={16} strokeWidth={1.5} /></Chip><span className="label">Мой аккаунт<span className="hint">Номер, имя пользователя, «О себе»</span></span><ChevronRight className="chev" size={18} strokeWidth={1.5} /></button>
        </div>
        {MAIN.map((g, k) => (
          <div className="reference-card" key={k}>
            {g.title ? <div className="section-label">{g.title}</div> : null}
            {g.rows.map(([id, label, hint, c, Icon]) => (
              <button key={id} className="setting" type="button" onClick={() => open(id)}>
                <Chip c={c}><Icon size={16} strokeWidth={1.5} /></Chip>
                <span className="label">{label}{hint ? <span className="hint">{hint}</span> : null}</span><ChevronRight className="chev" size={18} strokeWidth={1.5} />
              </button>
            ))}
          </div>
        ))}
        <p className="note center">LOPE · версия 1.0</p>
      </div>
      <Sheet open={more} onOpenChange={setMore} title="Ещё" closeButton>
        <div className="sheet-list">
          <button className="sheet-row" onClick={() => { setMore(false); onProfile(); }}><span className="icon-chip c-blue"><UserRound size={18} strokeWidth={1.5} /></span>Изменить профиль</button>
          <button className="sheet-row" onClick={() => { setMore(false); onLogout(); }}><span className="icon-chip c-red"><LogOut size={18} strokeWidth={1.5} /></span>Выйти</button>
        </div>
      </Sheet>
      {bdayEl}
      <Sheet open={ask} onOpenChange={setAsk} title="Задать вопрос" closeButton>
        <div className="sheet-list"><p className="note">Опишите проблему, и мы ответим как можно быстрее. Сейчас форма обращения в разработке.</p></div>
      </Sheet>
      {editSrc ? <AvatarEditor src={editSrc} onCancel={() => setEditSrc(null)} onSave={saveAvatar} /> : null}
      {toast ? <div className="toast">{toast}</div> : null}
    </>
  );
}
