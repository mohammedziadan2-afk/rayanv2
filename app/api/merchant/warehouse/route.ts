import { NextResponse } from "next/server"
import { sql } from "@/lib/db"
import { getCurrentMerchant } from "@/lib/merchant-auth"
import { ensureSchemaOnce } from "@/lib/merchant-db"
import { listMerchantReceipts, listWarehouseForMerchant } from "@/lib/warehouse-receipts"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    await ensureSchemaOnce()
    const merchant = await getCurrentMerchant()
    if (!merchant) return NextResponse.json({ error: "غير مسجّل الدخول" }, { status: 401 })
    if (!merchant.warehouse_name) return NextResponse.json({ warehouse_name: null, items: [], receipts: [] })
    const [items, receipts] = await Promise.all([
      listWarehouseForMerchant(sql as any, merchant.warehouse_name),
      listMerchantReceipts(sql as any, merchant.id),
    ])
    return NextResponse.json({ warehouse_name: merchant.warehouse_name, items, receipts })
  } catch (error) {
    console.error("merchant/warehouse error:", error)
    return NextResponse.json({ error: "حدث خطأ. حاول مرة أخرى." }, { status: 500 })
  }
}
