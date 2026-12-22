import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { walletOf } from "@/lib/wallet";

export const dynamic = "force-dynamic";

export async function GET() {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json(await walletOf(me.id));
}
