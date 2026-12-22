import { NextResponse } from "next/server";
import { and, eq, isNull, lt, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { BONUS, BONUS_PLUS, DAY, walletOf } from "@/lib/wallet";

export const dynamic = "force-dynamic";

export async function POST() {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const w = await walletOf(me.id);
  const amount = w?.plus ? BONUS_PLUS : BONUS;
  const rows = await db
    .update(users)
    .set({ balance: sql`${users.balance} + ${amount}`, lastBonusAt: new Date() })
    .where(and(eq(users.id, me.id), or(isNull(users.lastBonusAt), lt(users.lastBonusAt, new Date(Date.now() - DAY)))))
    .returning({ id: users.id });
  if (!rows.length) return NextResponse.json({ error: "Бонус уже получен, загляните позже" }, { status: 429 });
  return NextResponse.json(await walletOf(me.id));
}
