import { NextResponse } from "next/server"
import { sql } from "@/lib/db"
import { getCurrentMerchant, isSameOrigin } from "@/lib/merchant-auth"
import { ensureSchemaOnce } from "@/lib/merchant-db"
import { createReceipt } from "@/lib/warehouse-receipts"

export async function POST(request: Request) {
  try {
    if (!isSameOrigin(request)) return NextResponse.json({ error: "طلب غير مسموح" }, { status: 403 })
    await ensureSchemaOnce()
    const merchant = await getCurrentMerchant()
    if (!merchant) return NextResponse.json({ error: "غير مسجّل الدخول" }, { status: 401 })
    if (!merchant.warehouse_name) return NextResponse.json({ error: "لم يُربط حسابك بمستودع بعد" }, { status: 400 })
    const body = await request.json().catch(() => null)
    const itemId = Number(body?.item_id)
    if (!Number.isInteger(itemId)) return NextResponse.json({ error: "الصنف غير صحيح" }, { status: 400 })
    const result = await createReceipt(
      sql as any,
      { subscriberId: merchant.id, warehouseName: merchant.warehouse_name },
      { itemId, quantity: Number(body?.quantity), note: body?.note },
    )
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 })
    return NextResponse.json({ success: true, id: result.id })
  } catch (error) {
    console.error("merchant/receipts error:", error)
    return NextResponse.json({ error: "حدث خطأ. حاول مرة أخرى." }, { status: 500 })
  }
}
