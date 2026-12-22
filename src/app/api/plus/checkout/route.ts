import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

// Оформление LOPE Plus за рубли. Платёжный провайдер ещё не подключён.
// Когда будет готов: создайте здесь платёж (ЮKassa, CloudPayments и т.п.), верните ссылку на оплату
// в { url }, а в вебхуке провайдера продлевайте users.plusUntil на 30 дней после успешной оплаты.
export async function POST() {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json({ error: "Оплата пока не подключена, скоро появится" }, { status: 503 });
}
