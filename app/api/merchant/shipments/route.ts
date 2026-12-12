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
    const shipments = await sql`
      SELECT s.id, s.tracking_number, s.receiver_name, s.receiver_address, s.total_amount, s.status,
             s.delivery_status, s.current_tracking_stage, s.created_at,
             COALESCE(ss.delivery_fee, 0) AS delivery_fee, ss.issue_note
      FROM shipments s
      INNER JOIN subscriber_shipments ss ON s.id = ss.shipment_id
      WHERE ss.subscriber_id = ${merchant.id} AND s.deleted_at IS NULL
      ORDER BY ss.added_at DESC
    `
    return NextResponse.json({ shipments })
  } catch (error) {
    console.error("merchant/shipments error:", error)
    return NextResponse.json({ error: "حدث خطأ. حاول مرة أخرى." }, { status: 500 })
  }
}
