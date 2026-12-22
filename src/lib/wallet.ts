import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";

export const BONUS = 25;
export const BONUS_PLUS = 50;
export const PLUS_PRICE_RUB = 199; // подписка LOPE Plus, рублей в месяц
export const DAY = 24 * 60 * 60 * 1000;

export async function walletOf(id: number) {
  const [u] = await db
    .select({ balance: users.balance, last: users.lastBonusAt, until: users.plusUntil })
    .from(users)
    .where(eq(users.id, id))
    .limit(1);
  if (!u) return null;
  const next = u.last ? u.last.getTime() + DAY : 0;
  const plus = !!u.until && u.until.getTime() > Date.now();
  return {
    balance: u.balance,
    plus,
    plusUntil: plus ? u.until!.getTime() : null,
    nextBonusAt: next > Date.now() ? next : null,
    bonus: plus ? BONUS_PLUS : BONUS,
    priceRub: PLUS_PRICE_RUB,
  };
}
