import { sql } from "@/lib/db"
import { ensureMerchantSchema } from "@/lib/warehouse-receipts"

let ready: Promise<void> | null = null

// ينشئ الأعمدة والجداول الناقصة مرة واحدة لكل نسخة من الخادم
export function ensureSchemaOnce(): Promise<void> {
  if (!ready) {
    ready = ensureMerchantSchema(sql as any).catch((e) => {
      ready = null
      throw e
    })
  }
  return ready
}
