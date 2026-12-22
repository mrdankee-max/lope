import { and, eq, or } from "drizzle-orm";
import { db } from "@/db";
import { chats } from "@/db/schema";

// Демо-контакты отключены: список пуст, автоответов нет.
export const DEMO_USERS: { username: string; replies: string[] }[] = [];

export async function ensureDemoUsers() {
  // демо-контакты отключены
}

export function pairOf(a: number, b: number): [number, number] {
  return a <= b ? [a, b] : [b, a];
}

export async function getOrCreateChat(me: number, other: number) {
  const [a, b] = pairOf(me, other);
  const found = await db
    .select({ id: chats.id })
    .from(chats)
    .where(and(eq(chats.userA, a), eq(chats.userB, b)))
    .limit(1);
  if (found[0]) return found[0].id;
  const created = await db
    .insert(chats)
    .values({ userA: a, userB: b })
    .onConflictDoNothing()
    .returning({ id: chats.id });
  if (created[0]) return created[0].id;
  const again = await db
    .select({ id: chats.id })
    .from(chats)
    .where(and(eq(chats.userA, a), eq(chats.userB, b)))
    .limit(1);
  return again[0].id;
}

export async function welcomeUser(userId: number) {
  await getOrCreateChat(userId, userId);
}

export function isMember(chat: { userA: number; userB: number }, userId: number) {
  return chat.userA === userId || chat.userB === userId;
}

export const memberFilter = (userId: number) =>
  or(eq(chats.userA, userId), eq(chats.userB, userId));
