import { NextResponse } from "next/server";
import { and, desc, eq, isNull, lte, ne } from "drizzle-orm";
import { db } from "@/db";
import { messages, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getChatFor, toMsg, toUserLite } from "@/lib/queries";
import { DEMO_USERS } from "@/lib/seed";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const chatId = Number((await ctx.params).id);
  const chat = await getChatFor(chatId, me.id);
  if (!chat) return NextResponse.json({ error: "not found" }, { status: 404 });

  const now = new Date();
  await db
    .update(messages)
    .set({ readAt: now })
    .where(
      and(
        eq(messages.chatId, chatId),
        ne(messages.senderId, me.id),
        isNull(messages.readAt),
        lte(messages.createdAt, now),
      ),
    );

  const rows = await db
    .select()
    .from(messages)
    .where(and(eq(messages.chatId, chatId), lte(messages.createdAt, now)))
    .orderBy(desc(messages.createdAt), desc(messages.id))
    .limit(300);

  const peerId = chat.userA === me.id ? chat.userB : chat.userA;
  const peerRows = await db.select().from(users).where(eq(users.id, peerId)).limit(1);

  return NextResponse.json({
    messages: rows.reverse().map(toMsg),
    peer: peerRows[0] ? toUserLite(peerRows[0]) : null,
    saved: chat.userA === chat.userB,
  });
}

export async function POST(req: Request, ctx: Ctx) {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const chatId = Number((await ctx.params).id);
  const chat = await getChatFor(chatId, me.id);
  if (!chat) return NextResponse.json({ error: "not found" }, { status: 404 });

  const body = await req.json().catch(() => null);
  const text = String(body?.text ?? "").trim();
  if (!text || text.length > 4000) {
    return NextResponse.json({ error: "Сообщение пустое или слишком длинное" }, { status: 400 });
  }
  let replyToId: number | null = null;
  if (body?.replyToId != null) {
    const r = Number(body.replyToId);
    const target = Number.isInteger(r)
      ? await db
          .select({ id: messages.id })
          .from(messages)
          .where(and(eq(messages.id, r), eq(messages.chatId, chatId)))
          .limit(1)
      : [];
    if (target[0]) replyToId = target[0].id;
  }

  const saved = chat.userA === chat.userB;
  const now = new Date();
  const inserted = await db
    .insert(messages)
    .values({ chatId, senderId: me.id, text, replyToId, readAt: saved ? now : null })
    .returning();

  // Demo contacts answer automatically, a moment later.
  const peerId = chat.userA === me.id ? chat.userB : chat.userA;
  if (!saved) {
    const peerRows = await db.select().from(users).where(eq(users.id, peerId)).limit(1);
    const peer = peerRows[0];
    const demo = peer?.isBot ? DEMO_USERS.find((d) => d.username === peer.username) : null;
    if (peer && demo) {
      const delay = 1200 + Math.floor(Math.random() * 1600);
      const at = new Date(now.getTime() + delay);
      const reply = demo.replies[Math.floor(Math.random() * demo.replies.length)];
      await db
        .update(messages)
        .set({ readAt: new Date(at.getTime() - 600) })
        .where(eq(messages.id, inserted[0].id));
      await db.insert(messages).values({ chatId, senderId: peer.id, text: reply, createdAt: at });
    }
  }

  return NextResponse.json({ message: toMsg(inserted[0]) });
}
