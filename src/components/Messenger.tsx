"use client";
import { useCallback, useEffect, useState } from "react";
import { PenLine, Megaphone, Users, UserPlus, Check } from "lucide-react";
import { Sheet, Button } from "@/vendor/glisse";
import GlassIconButton from "./GlassIconButton";
import Sticker from "./Sticker";
import type { ChatItem, Me, UserLite } from "@/lib/types";
import { api } from "@/lib/client";
import { useSettings } from "@/lib/settings";
import { createChannel, loadChannels, type LocalChannel } from "@/lib/channels";
import AuthScreen from "./AuthScreen";
import ContactsView from "./ContactsView";
import ChatView from "./ChatView";
import ChatList from "./ChatList";
import ChannelView from "./ChannelView";
import Dock, { type Tab } from "./Dock";
import ProfileView from "./ProfileView";
import SettingsView from "./SettingsView";

type ActiveChat = {
  id: number;
  peer: UserLite;
  saved: boolean;
};

export default function Messenger({ initialMe }: { initialMe: Me | null }) {
  const [me, setMe] = useState(initialMe);
  const [tab, setTab] = useState<Tab>("chats");
  const [settings, update] = useSettings();
  const [sheet, setSheet] = useState(false);
  const [toast, setToast] = useState("");
  const [chats, setChats] = useState<ChatItem[]>([]);
  const [chatsLoaded, setChatsLoaded] = useState(false);
  const [active, setActive] = useState<ActiveChat | null>(null);
  const [groupMode, setGroupMode] = useState(false);
  const [picked, setPicked] = useState<number[]>([]);
  const [channelOpen, setChannelOpen] = useState(false);
  const [channelName, setChannelName] = useState("");
  const [channelAbout, setChannelAbout] = useState("");
  const [channels, setChannels] = useState<LocalChannel[]>([]);
  const [activeChannel, setActiveChannel] = useState<LocalChannel | null>(null);

  const notify = (t: string) => {
    setSheet(false);
    setToast(t);
    setTimeout(() => setToast(""), 2200);
  };

  const loadChats = useCallback(() => {
    if (!me) return;
    api<{ chats: ChatItem[] }>("/api/chats")
      .then((r) => {
        setChats(r.chats.filter((c) => c.saved || !c.peer.isBot));
        setChatsLoaded(true);
      })
      .catch(() => setChatsLoaded(true));
    try {
      setChannels(loadChannels());
    } catch {
      /* ignore */
    }
  }, [me]);

  useEffect(() => {
    loadChats();
  }, [loadChats]);

  async function openUser(u: UserLite) {
    if (u.isBot) return;
    try {
      const r = await api<{ chatId: number }>("/api/chats", {
        method: "POST",
        body: JSON.stringify({ userId: u.id }),
      });
      setActive({ id: r.chatId, peer: u, saved: false });
      setTab("chats");
      setGroupMode(false);
      loadChats();
    } catch (e) {
      notify(e instanceof Error ? e.message : "Не удалось открыть чат");
    }
  }

  function openChatItem(c: ChatItem) {
    setActive({ id: c.id, peer: c.peer, saved: c.saved });
  }

  function togglePick(u: UserLite) {
    setPicked((prev) => (prev.includes(u.id) ? prev.filter((id) => id !== u.id) : [...prev, u.id]));
  }

  async function createGroup() {
    if (picked.length === 0) return notify("Выберите хотя бы одного участника");
    try {
      const list = await api<{ users: UserLite[] }>("/api/users");
      const target = list.users.find((u) => u.id === picked[0]);
      if (!target) return notify("Контакт не найден");
      await openUser(target);
      notify(picked.length > 1 ? `Чат с ${target.name} (+${picked.length - 1})` : `Чат с ${target.name}`);
      setGroupMode(false);
      setPicked([]);
    } catch {
      notify("Не удалось создать группу");
    }
  }

  function onCreateChannel() {
    const name = channelName.trim();
    if (!name) return notify("Введите название канала");
    const ch = createChannel(name, channelAbout);
    setChannels(loadChannels());
    setChannelOpen(false);
    setChannelName("");
    setChannelAbout("");
    setActiveChannel(ch);
    setTab("chats");
  }

  if (!me) return <AuthScreen onDone={async () => setMe((await api<{ me: Me }>("/api/me")).me)} />;

  if (activeChannel) {
    return (
      <div className="app reference-app orbit-ui">
        <aside className="side">
          <ChannelView
            channel={activeChannel}
            onBack={() => {
              setActiveChannel(null);
              setChannels(loadChannels());
            }}
            onChange={(c) => {
              setActiveChannel(c);
              setChannels(loadChannels());
            }}
          />
        </aside>
      </div>
    );
  }

  if (active) {
    return (
      <div className="app reference-app orbit-ui">
        <aside className="side">
          <ChatView
            chatId={active.id}
            me={me}
            peerHint={active.peer}
            savedHint={active.saved}
            settings={settings}
            onBack={() => {
              setActive(null);
              loadChats();
            }}
            onChanged={loadChats}
          />
        </aside>
      </div>
    );
  }

  const hasList = chatsLoaded && (chats.length > 0 || channels.length > 0);

  return (
    <div className="app reference-app orbit-ui">
      <aside className="side">
        <div className="screen-transition" key={tab + (groupMode ? "-g" : "")}>
          {tab === "chats" &&
            (hasList ? (
              <>
                <ChatList
                  meId={me.id}
                  chats={chats}
                  loaded={chatsLoaded}
                  activeId={null}
                  showChecks={settings.showChecks}
                  onOpenChat={openChatItem}
                  onOpenUser={openUser}
                  onMenu={() => setTab("settings")}
                  onCompose={() => setSheet(true)}
                />
                {channels.length > 0 ? (
                  <div className="channel-rail">
                    <div className="section-label">Каналы</div>
                    {channels.map((c) => (
                      <button key={c.id} type="button" className="row contact-row" onClick={() => setActiveChannel(c)}>
                        <span className="channel-avatar">
                          <Megaphone size={18} strokeWidth={1.5} />
                        </span>
                        <span className="row-body" style={{ gap: 0 }}>
                          <span className="row-name">{c.name}</span>
                          <span className="row-text">{c.posts[0]?.text || "Нет постов"}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                ) : null}
              </>
            ) : (
              <>
                <header className="appbar">
                  <h1 className="appbar-title">LOPE</h1>
                </header>
                <div className="empty no-chats">
                  <Sticker id="005" size={150} />
                  <strong>Чатов пока нет</strong>
                  <span>Создайте канал или откройте контакт</span>
                </div>
              </>
            ))}
          {tab === "contacts" && (
            <ContactsView onOpenUser={openUser} selectMode={groupMode} selected={picked} onToggle={togglePick} />
          )}
          {tab === "settings" && (
            <SettingsView
              me={me}
              onSaved={setMe}
              settings={settings}
              update={update}
              onProfile={() => setTab("profile")}
              onCreateChannel={() => setChannelOpen(true)}
              onLogout={async () => {
                await api("/api/auth/logout", { method: "POST" });
                setMe(null);
              }}
            />
          )}
          {tab === "profile" && <ProfileView me={me} onSaved={setMe} />}
        </div>
        {tab === "chats" ? (
          <div className="fab-wrap">
            <GlassIconButton
              icon={<PenLine size={22} strokeWidth={1.5} />}
              accent
              size={48}
              aria-label="Создать"
              onClick={() => setSheet(true)}
            />
          </div>
        ) : null}
        {tab === "contacts" && groupMode ? (
          <div className="fab-wrap">
            <GlassIconButton icon={<Check size={22} strokeWidth={1.8} />} accent size={48} aria-label="Готово" onClick={createGroup} />
          </div>
        ) : null}
        <Dock
          tab={tab}
          onChange={(t) => {
            setTab(t);
            if (t !== "contacts") {
              setGroupMode(false);
              setPicked([]);
            }
          }}
          unread={chats.reduce((n, c) => n + c.unread, 0)}
        />
      </aside>

      <Sheet open={sheet} onOpenChange={setSheet} title="Создать" closeButton>
        <div className="sheet-list">
          <button
            className="sheet-row"
            onClick={() => {
              setSheet(false);
              setChannelOpen(true);
            }}
          >
            <span className="icon-chip c-orange">
              <Megaphone size={18} strokeWidth={1.5} />
            </span>
            Создать канал
          </button>
          <button
            className="sheet-row"
            onClick={() => {
              setSheet(false);
              setGroupMode(true);
              setPicked([]);
              setTab("contacts");
              notify("Выберите контакты и нажмите галочку");
            }}
          >
            <span className="icon-chip c-green">
              <Users size={18} strokeWidth={1.5} />
            </span>
            Создать группу
          </button>
          <button
            className="sheet-row"
            onClick={() => {
              setSheet(false);
              setGroupMode(false);
              setTab("contacts");
            }}
          >
            <span className="icon-chip c-blue">
              <UserPlus size={18} strokeWidth={1.5} />
            </span>
            Новый контакт
          </button>
        </div>
      </Sheet>

      <Sheet open={channelOpen} onOpenChange={setChannelOpen} title="Новый канал" closeButton>
        <div className="sheet-list" style={{ padding: "8px 16px 20px" }}>
          <input
            className="field-input glass-field"
            placeholder="Название канала"
            value={channelName}
            maxLength={40}
            onChange={(e) => setChannelName(e.target.value)}
            autoFocus
          />
          <input
            className="field-input glass-field"
            placeholder="Описание (необязательно)"
            value={channelAbout}
            maxLength={120}
            onChange={(e) => setChannelAbout(e.target.value)}
            style={{ marginTop: 8 }}
          />
          <p className="note">Канал — лента публикаций. Подписчики смогут читать ваши посты.</p>
          <Button variant="filled" onClick={onCreateChannel} style={{ width: "100%", marginTop: 12 }}>
            Создать канал
          </Button>
        </div>
      </Sheet>
      {toast ? <div className="toast">{toast}</div> : null}
    </div>
  );
}
