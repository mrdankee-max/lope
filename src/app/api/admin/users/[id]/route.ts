import { NextResponse } from "next/server";
import { and, eq, ne, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { adminGuard } from "@/lib/admin";
import { DAY } from "@/lib/wallet";

export const dynamic = "force-dynamic";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await adminGuard(req);
  if (denied) return denied;
  const id = Number((await params).id);
  const body = await req.json().catch(() => null);
  if (!Number.isInteger(id) || !body) return bad("Неверный запрос");
  const [cur] = await db.select({ until: users.plusUntil }).from(users).where(eq(users.id, id)).limit(1);
  if (!cur) return bad("Пользователь не найден", 404);

  const set: { username?: string; balance?: SQL; plusUntil?: Date | null } = {};
  if (body.username !== undefined) {
    const u = String(body.username).trim().replace(/^@/, "").toLowerCase();
    if (!/^[a-z0-9_]{3,24}$/.test(u)) return bad("Юзернейм: 3–24 символа, латиница, цифры и _");
    const taken = await db.select({ id: users.id }).from(users).where(and(eq(users.username, u), ne(users.id, id))).limit(1);
    if (taken.length) return bad("Этот юзернейм уже занят", 409);
    set.username = u;
  }
  if (body.addBalance !== undefined) {
    const n = Number(body.addBalance);
    if (!Number.isInteger(n) || Math.abs(n) > 10_000_000) return bad("Лупы: целое число");
    set.balance = sql`GREATEST(0, ${users.balance} + ${n})`;
  }
  if (body.plusDays !== undefined) {
    const d = Number(body.plusDays);
    if (!Number.isInteger(d) || d < 0 || d > 3650) return bad("Дни подписки: от 0 до 3650");
    set.plusUntil = d === 0 ? null : new Date(Math.max(Date.now(), cur.until?.getTime() ?? 0) + d * DAY);
  }
  if (!Object.keys(set).length) return bad("Нечего менять");
  const [row] = await db.update(users).set(set).where(eq(users.id, id))
    .returning({ id: users.id, username: users.username, name: users.name, balance: users.balance, plusUntil: users.plusUntil, isBot: users.isBot });
  return NextResponse.json({ user: { ...row, plusUntil: row.plusUntil ? row.plusUntil.getTime() : null } });
}
