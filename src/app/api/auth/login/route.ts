import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession, verifyPassword } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const username = String(body?.username ?? "")
    .trim()
    .replace(/^@/, "")
    .toLowerCase();
  const password = String(body?.password ?? "");

  const rows = await db.select().from(users).where(eq(users.username, username)).limit(1);
  const user = rows[0];
  if (!user || user.isBot || !verifyPassword(password, user.passwordHash)) {
    return NextResponse.json({ error: "Неверное имя пользователя или пароль" }, { status: 401 });
  }
  await createSession(user.id);
  return NextResponse.json({ ok: true });
}
