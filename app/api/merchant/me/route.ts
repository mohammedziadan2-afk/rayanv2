import { NextResponse } from "next/server"
import { sql } from "@/lib/db"
import { getCurrentMerchant } from "@/lib/merchant-auth"
import { ensureSchemaOnce } from "@/lib/merchant-db"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    await ensureSchemaOnce()
    const merchant = await getCurrentMerchant()
    if (!merchant) return NextResponse.json({ error: "غير مسجّل الدخول" }, { status: 401 })
    const stats = await sql`
      SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE s.delivery_status = 'delivered' OR s.current_tracking_stage >= 5)::int AS delivered
      FROM shipments s
      INNER JOIN subscriber_shipments ss ON s.id = ss.shipment_id
      WHERE ss.subscriber_id = ${merchant.id} AND s.deleted_at IS NULL
    `
    const pending = await sql`
      SELECT COUNT(*)::int AS c FROM warehouse_receipts WHERE subscriber_id = ${merchant.id} AND status = 'pending'
    `
    return NextResponse.json({
      merchant: { id: merchant.id, full_name: merchant.full_name, warehouse_name: merchant.warehouse_name },
      stats: { shipments: stats[0]?.total ?? 0, delivered: stats[0]?.delivered ?? 0, pending_receipts: pending[0]?.c ?? 0 },
    })
  } catch (error) {
    console.error("merchant/me error:", error)
    return NextResponse.json({ error: "حدث خطأ. حاول مرة أخرى." }, { status: 500 })
  }
}
