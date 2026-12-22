import { NextResponse } from "next/server";
import { desc, ilike, or } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { adminGuard } from "@/lib/admin";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const denied = await adminGuard(req);
  if (denied) return denied;
  const q = new URL(req.url).searchParams.get("q")?.trim().replace(/^@/, "").replace(/[%_]/g, "") ?? "";
  const rows = await db
    .select({ id: users.id, username: users.username, name: users.name, balance: users.balance, plusUntil: users.plusUntil, isBot: users.isBot })
    .from(users)
    .where(q ? or(ilike(users.username, `%${q}%`), ilike(users.name, `%${q}%`)) : undefined)
    .orderBy(desc(users.createdAt))
    .limit(50);
  return NextResponse.json({ users: rows.map((r) => ({ ...r, plusUntil: r.plusUntil ? r.plusUntil.getTime() : null })) });
}
