import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession, hashPassword } from "@/lib/auth";
import { welcomeUser } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const name = String(body?.name ?? "").trim();
  const username = String(body?.username ?? "")
    .trim()
    .replace(/^@/, "")
    .toLowerCase();
  const password = String(body?.password ?? "");

  if (name.length < 1 || name.length > 40) {
    return NextResponse.json({ error: "Введите имя до 40 символов" }, { status: 400 });
  }
  if (!/^[a-z0-9_]{3,24}$/.test(username)) {
    return NextResponse.json(
      { error: "Имя пользователя: 3–24 символа, латиница, цифры и _" },
      { status: 400 },
    );
  }
  if (password.length < 6) {
    return NextResponse.json({ error: "Пароль не короче 6 символов" }, { status: 400 });
  }

  const taken = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.username, username))
    .limit(1);
  if (taken.length > 0) {
    return NextResponse.json({ error: "Это имя пользователя уже занято" }, { status: 409 });
  }

  const created = await db
    .insert(users)
    .values({ name, username, passwordHash: hashPassword(password) })
    .returning({ id: users.id });
  const id = created[0].id;
  await welcomeUser(id);
  await createSession(id);
  return NextResponse.json({ ok: true });
}
