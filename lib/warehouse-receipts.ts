// منطق استلامات التجار من المستودع. يأخذ دالة sql كمعامل ليسهل اختباره على Postgres محلي.
export type Sql = (strings: TemplateStringsArray, ...values: any[]) => Promise<any[]>

export async function ensureMerchantSchema(q: Sql) {
  await q`ALTER TABLE subscribers ADD COLUMN IF NOT EXISTS warehouse_name TEXT`
  await q`
    CREATE TABLE IF NOT EXISTS warehouse_receipts (
      id SERIAL PRIMARY KEY,
      subscriber_id INTEGER NOT NULL,
      warehouse_name TEXT NOT NULL,
      item_id INTEGER NOT NULL,
      item_name TEXT NOT NULL,
      quantity NUMERIC NOT NULL CHECK (quantity > 0),
      note TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      review_note TEXT,
      reviewed_by TEXT,
      reviewed_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ DEFAULT NOW()
    )
  `
  await q`CREATE INDEX IF NOT EXISTS idx_wr_status ON warehouse_receipts(status)`
  await q`CREATE INDEX IF NOT EXISTS idx_wr_sub ON warehouse_receipts(subscriber_id)`
}

// أصناف مستودع التاجر مع الكمية المعلّقة (طلبات لم تُعتمد بعد)
export async function listWarehouseForMerchant(q: Sql, warehouseName: string) {
  return q`
    SELECT i.id, i.item_name, i.unit,
           COALESCE(i.received_quantity, 0) AS received_quantity,
           COALESCE(i.delivered_quantity, 0) AS delivered_quantity,
           COALESCE(i.quantity, 0) AS quantity,
           COALESCE((SELECT SUM(r.quantity) FROM warehouse_receipts r
                     WHERE r.item_id = i.id AND r.status = 'pending'), 0) AS pending_quantity
    FROM warehouse_inventory i
    WHERE i.warehouse_name = ${warehouseName}
    ORDER BY i.item_name
  `
}

export async function listMerchantReceipts(q: Sql, subscriberId: number) {
  return q`
    SELECT id, item_name, quantity, note, status, review_note, created_at, reviewed_at
    FROM warehouse_receipts WHERE subscriber_id = ${subscriberId}
    ORDER BY created_at DESC LIMIT 100
  `
}

export type CreateResult = { ok: true; id: number } | { ok: false; error: string }

// التاجر يسجّل ما استلمه. لا يمس المخزون: يُنشأ طلب بانتظار اعتماد الإدارة.
export async function createReceipt(
  q: Sql,
  m: { subscriberId: number; warehouseName: string },
  input: { itemId: number; quantity: number; note?: string | null },
): Promise<CreateResult> {
  const qty = Number(input.quantity)
  if (!Number.isFinite(qty) || qty <= 0 || qty > 1_000_000) return { ok: false, error: "الكمية غير صحيحة" }
  const rounded = Math.round(qty * 100) / 100
  const note = (input.note || "").toString().trim().slice(0, 300) || null
  // الإدخال شرطي داخل جملة واحدة: الصنف يجب أن يكون في مستودع هذا التاجر والكمية ≤ المتاح بعد طرح المعلّق
  const rows = await q`
    INSERT INTO warehouse_receipts (subscriber_id, warehouse_name, item_id, item_name, quantity, note)
    SELECT ${m.subscriberId}, i.warehouse_name, i.id, i.item_name, ${rounded}, ${note}
    FROM warehouse_inventory i
    WHERE i.id = ${input.itemId} AND i.warehouse_name = ${m.warehouseName}
      AND COALESCE(i.quantity, 0) - COALESCE((SELECT SUM(r.quantity) FROM warehouse_receipts r
            WHERE r.item_id = i.id AND r.status = 'pending'), 0) >= ${rounded}
    RETURNING id
  `
  if (rows.length === 0) {
    const item = await q`SELECT id FROM warehouse_inventory WHERE id = ${input.itemId} AND warehouse_name = ${m.warehouseName}`
    return { ok: false, error: item.length === 0 ? "الصنف غير موجود في مستودعك" : "الكمية المطلوبة أكبر من المتاح في المستودع" }
  }
  return { ok: true, id: Number(rows[0].id) }
}

export async function listReceiptsForAdmin(q: Sql, status: string) {
  return q`
    SELECT r.id, r.subscriber_id, r.warehouse_name, r.item_id, r.item_name, r.quantity, r.note, r.status,
           r.review_note, r.reviewed_by, r.reviewed_at, r.created_at,
           s.full_name AS merchant_name, s.company_name,
           COALESCE(i.quantity, 0) AS current_quantity, i.unit
    FROM warehouse_receipts r
    LEFT JOIN subscribers s ON s.id = r.subscriber_id
    LEFT JOIN warehouse_inventory i ON i.id = r.item_id
    WHERE r.status = ${status}
    ORDER BY r.created_at DESC LIMIT 300
  `
}

export async function pendingReceiptsCount(q: Sql): Promise<number> {
  const rows = await q`SELECT COUNT(*)::int AS c FROM warehouse_receipts WHERE status = 'pending'`
  return Number(rows[0]?.c || 0)
}

export type ReviewResult = { ok: true } | { ok: false; error: string }

// اعتماد: جملة واحدة ذرّية. تغيّر حالة الطلب وتطرح الكمية من الصنف معًا، ولا تنجح إلا إذا كانت الكمية كافية وما زال الطلب معلّقًا.
export async function approveReceipt(q: Sql, id: number, reviewer: string): Promise<ReviewResult> {
  const rows = await q`
    WITH r AS (
      SELECT * FROM warehouse_receipts WHERE id = ${id} AND status = 'pending' FOR UPDATE
    ), u AS (
      UPDATE warehouse_inventory i
      SET delivered_quantity = COALESCE(i.delivered_quantity, 0) + r.quantity,
          quantity = COALESCE(i.quantity, 0) - r.quantity
      FROM r
      WHERE i.id = r.item_id AND COALESCE(i.quantity, 0) >= r.quantity
      RETURNING i.id AS item_id, i.warehouse_name, i.item_name, r.quantity AS q, r.id AS rid,
                COALESCE(i.quantity, 0) AS new_qty, r.subscriber_id
    ), done AS (
      UPDATE warehouse_receipts w
      SET status = 'approved', reviewed_by = ${reviewer}, reviewed_at = NOW()
      FROM u WHERE w.id = u.rid
      RETURNING w.id
    )
    SELECT u.item_id, u.warehouse_name, u.item_name, u.q, u.new_qty, u.subscriber_id FROM u JOIN done ON done.id = u.rid
  `
  if (rows.length === 0) {
    const cur = await q`SELECT status FROM warehouse_receipts WHERE id = ${id}`
    if (cur.length === 0) return { ok: false, error: "الطلب غير موجود" }
    if (cur[0].status !== "pending") return { ok: false, error: "تمت مراجعة هذا الطلب مسبقًا" }
    return { ok: false, error: "الكمية في المستودع أقل من الكمية المطلوبة، لا يمكن الاعتماد" }
  }
  const row = rows[0]
  const newQty = Number(row.new_qty)
  const qty = Number(row.q)
  await q`
    INSERT INTO warehouse_movements (warehouse_name, item_name, movement_type, quantity, previous_quantity, new_quantity, notes)
    VALUES (${row.warehouse_name}, ${row.item_name}, 'delivered', ${qty}, ${newQty + qty}, ${newQty},
            ${"استلام تاجر (رقم المشترك " + row.subscriber_id + ") - اعتمدته الإدارة"})
  `
  return { ok: true }
}

export async function rejectReceipt(q: Sql, id: number, reviewer: string, reason?: string | null): Promise<ReviewResult> {
  const note = (reason || "").toString().trim().slice(0, 300) || null
  const rows = await q`
    UPDATE warehouse_receipts SET status = 'rejected', reviewed_by = ${reviewer}, reviewed_at = NOW(), review_note = ${note}
    WHERE id = ${id} AND status = 'pending' RETURNING id
  `
  if (rows.length === 0) return { ok: false, error: "الطلب غير موجود أو تمت مراجعته مسبقًا" }
  return { ok: true }
}
