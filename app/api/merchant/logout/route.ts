import { NextResponse } from "next/server"
import { endMerchantSession, isSameOrigin } from "@/lib/merchant-auth"

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "طلب غير مسموح" }, { status: 403 })
  await endMerchantSession()
  return NextResponse.json({ success: true })
}
