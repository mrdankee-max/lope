import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { listChats } from "@/lib/queries";
import { ensureDemoUsers, getOrCreateChat } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET() {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const chats = await listChats(me.id);
  return NextResponse.json({ chats });
}

// Open (or create) a direct chat with a user.
export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const userId = Number(body?.userId);
  if (!Number.isInteger(userId)) {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }
  await ensureDemoUsers();
  const target = await db.select({ id: users.id }).from(users).where(eq(users.id, userId)).limit(1);
  if (!target[0]) return NextResponse.json({ error: "not found" }, { status: 404 });
  const chatId = await getOrCreateChat(me.id, userId);
  return NextResponse.json({ chatId });
}
