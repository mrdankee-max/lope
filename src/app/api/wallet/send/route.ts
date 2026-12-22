import { NextResponse } from "next/server";
import { and, eq, gte, sql } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { walletOf } from "@/lib/wallet";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const username = String(body?.username ?? "").trim().replace(/^@/, "").toLowerCase();
  const amount = Number(body?.amount);
  if (!username) return NextResponse.json({ error: "Укажите @username получателя" }, { status: 400 });
  if (!Number.isInteger(amount) || amount < 1 || amount > 100000) {
    return NextResponse.json({ error: "Сумма: целое число от 1" }, { status: 400 });
  }
  try {
    await db.transaction(async (tx) => {
      const [to] = await tx.select({ id: users.id }).from(users).where(sql`lower(${users.username}) = ${username}`).limit(1);
      if (!to) throw new Error("Пользователь не найден");
      if (to.id === me.id) throw new Error("Нельзя отправить самому себе");
      const debit = await tx.update(users).set({ balance: sql`${users.balance} - ${amount}` })
        .where(and(eq(users.id, me.id), gte(users.balance, amount))).returning({ id: users.id });
      if (!debit.length) throw new Error("Не хватает Лупов");
      await tx.update(users).set({ balance: sql`${users.balance} + ${amount}` }).where(eq(users.id, to.id));
    });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Не удалось отправить" }, { status: 400 });
  }
  return NextResponse.json(await walletOf(me.id));
}
