import { NextResponse } from "next/server";
import { and, asc, eq, ilike, ne, or } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { toUserLite } from "@/lib/queries";

export const dynamic = "force-dynamic";

const BLOCKED = new Set([
  "anna_volkova",
  "maxim_orlov",
  "daria_sokolova",
  "lope",
  "lope_service",
]);

export async function GET(req: Request) {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().replace(/^@/, "");
  const like = `%${q.replace(/[%_\\]/g, "")}%`;
  const rows = await db
    .select()
    .from(users)
    .where(
      q
        ? and(ne(users.id, me.id), eq(users.isBot, false), or(ilike(users.name, like), ilike(users.username, like)))
        : and(ne(users.id, me.id), eq(users.isBot, false)),
    )
    .orderBy(asc(users.name))
    .limit(100);

  const filtered = rows.filter(
    (u) =>
      !BLOCKED.has(u.username.toLowerCase()) &&
      !/демо/i.test(u.bio || "") &&
      !/демо-контакт/i.test(u.bio || "") &&
      !/demo/i.test(u.bio || ""),
  );

  return NextResponse.json({ users: filtered.map(toUserLite) });
}
