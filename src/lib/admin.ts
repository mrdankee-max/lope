import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

// Панель разработчика работает только если на сервере задан ADMIN_KEY.
export async function adminGuard(req: Request): Promise<NextResponse | null> {
  const key = process.env.ADMIN_KEY;
  if (!key) return NextResponse.json({ error: "not found" }, { status: 404 });
  const got = req.headers.get("x-admin-key") ?? "";
  const a = Buffer.from(got), b = Buffer.from(key);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    await new Promise((r) => setTimeout(r, 500));
    return NextResponse.json({ error: "Неверный ключ" }, { status: 401 });
  }
  return null;
}
