import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { ensureSchema } from "@/db";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureSchema().catch(() => {});
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json({ me });
}

export async function PATCH(req: Request) {
  await ensureSchema().catch(() => {});
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const name = String(body?.name ?? me.name).trim();
  const bio = String(body?.bio ?? me.bio).trim();
  if (name.length < 1 || name.length > 40) {
    return NextResponse.json({ error: "Имя: от 1 до 40 символов" }, { status: 400 });
  }
  if (bio.length > 140) {
    return NextResponse.json({ error: "О себе: не больше 140 символов" }, { status: 400 });
  }
  let birthday = me.birthday ?? null;
  if (body && "birthday" in body) {
    const b = String(body.birthday ?? "").trim();
    if (b === "") birthday = null;
    else if (/^\d{4}-\d{2}-\d{2}$/.test(b) && b >= "1900-01-01" && b <= new Date().toISOString().slice(0, 10)) birthday = b;
    else return NextResponse.json({ error: "Некорректная дата" }, { status: 400 });
  }
  let avatarUrl = me.avatarUrl ?? null;
  if (body && "avatarUrl" in body) {
    const a = body.avatarUrl;
    if (a === null || a === "") avatarUrl = null;
    else if (typeof a === "string" && a.startsWith("data:image/") && a.length < 900_000) avatarUrl = a;
    else if (typeof a === "string" && (a.startsWith("/") || a.startsWith("https://")) && a.length < 2048) avatarUrl = a;
    else return NextResponse.json({ error: "Некорректный аватар" }, { status: 400 });
  }
  await db.update(users).set({ name, bio, birthday, avatarUrl }).where(eq(users.id, me.id));
  return NextResponse.json({ me: { ...me, name, bio, birthday, avatarUrl } });
}
