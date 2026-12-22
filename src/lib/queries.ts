import { and, desc, eq, inArray, isNull, lte, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { chats, messages, users } from "@/db/schema";
import type { ChatItem, Msg, UserLite } from "@/lib/types";

const ONLINE_WINDOW_MS = 30_000;

type UserRow = typeof users.$inferSelect;
type MsgRow = typeof messages.$inferSelect;

export function toUserLite(u: UserRow): UserLite {
  return {
    id: u.id,
    username: u.username,
    name: u.name,
    bio: u.bio,
    isBot: u.isBot,
    online: !u.isBot && Date.now() - u.lastSeen.getTime() < ONLINE_WINDOW_MS,
    lastSeen: u.lastSeen.toISOString(),
    avatarUrl: u.avatarUrl ?? null,
  };
}

export function toMsg(m: MsgRow): Msg {
  const now = Date.now();
  return {
    id: m.id,
    chatId: m.chatId,
    senderId: m.senderId,
    text: m.text,
    replyToId: m.replyToId,
    createdAt: m.createdAt.toISOString(),
    editedAt: m.editedAt ? m.editedAt.toISOString() : null,
    readAt: m.readAt && m.readAt.getTime() <= now ? m.readAt.toISOString() : null,
  };
}

export async function listChats(me: number): Promise<ChatItem[]> {
  const rows = await db
    .select()
    .from(chats)
    .where(sql`${chats.userA} = ${me} or ${chats.userB} = ${me}`);
  if (rows.length === 0) return [];

  const ids = rows.map((c) => c.id);
  const peerIds = [...new Set(rows.map((c) => (c.userA === me ? c.userB : c.userA)))];
  const now = new Date();

  const [peers, lasts, unreads] = await Promise.all([
    db.select().from(users).where(inArray(users.id, peerIds)),
    db
      .selectDistinctOn([messages.chatId])
      .from(messages)
      .where(and(inArray(messages.chatId, ids), lte(messages.createdAt, now)))
      .orderBy(messages.chatId, desc(messages.createdAt), desc(messages.id)),
    db
      .select({ chatId: messages.chatId, count: sql<number>`count(*)::int` })
      .from(messages)
      .where(
        and(
          inArray(messages.chatId, ids),
          ne(messages.senderId, me),
          isNull(messages.readAt),
          lte(messages.createdAt, now),
        ),
      )
      .groupBy(messages.chatId),
  ]);

  const peerMap = new Map(peers.map((p) => [p.id, p]));
  const lastMap = new Map(lasts.map((m) => [m.chatId, m]));
  const unreadMap = new Map(unreads.map((u) => [u.chatId, u.count]));

  const items: ChatItem[] = [];
  for (const c of rows) {
    const peerId = c.userA === me ? c.userB : c.userA;
    const peer = peerMap.get(peerId);
    if (!peer) continue;
    const last = lastMap.get(c.id);
    items.push({
      id: c.id,
      saved: c.userA === c.userB,
      peer: toUserLite(peer),
      last: last ? toMsg(last) : null,
      unread: unreadMap.get(c.id) ?? 0,
    });
  }

  // Saved messages always stay in the list, others only once there is a message.
  return items
    .filter((i) => i.saved || i.last)
    .sort((a, b) => {
      const ta = a.last ? new Date(a.last.createdAt).getTime() : 0;
      const tb = b.last ? new Date(b.last.createdAt).getTime() : 0;
      return tb - ta;
    });
}

export async function getChatFor(chatId: number, me: number) {
  const rows = await db.select().from(chats).where(eq(chats.id, chatId)).limit(1);
  const chat = rows[0];
  if (!chat) return null;
  if (chat.userA !== me && chat.userB !== me) return null;
  return chat;
}
