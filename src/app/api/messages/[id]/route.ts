import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { messages } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { toMsg } from "@/lib/queries";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, ctx: Ctx) {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const id = Number((await ctx.params).id);
  const body = await req.json().catch(() => null);
  const text = String(body?.text ?? "").trim();
  if (!text || text.length > 4000) {
    return NextResponse.json({ error: "Сообщение пустое или слишком длинное" }, { status: 400 });
  }
  const updated = await db
    .update(messages)
    .set({ text, editedAt: new Date() })
    .where(and(eq(messages.id, id), eq(messages.senderId, me.id)))
    .returning();
  if (!updated[0]) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({ message: toMsg(updated[0]) });
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const id = Number((await ctx.params).id);
  const deleted = await db
    .delete(messages)
    .where(and(eq(messages.id, id), eq(messages.senderId, me.id)))
    .returning({ id: messages.id });
  if (!deleted[0]) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
