import { cookies } from "next/headers"
import { sql } from "@/lib/db"
import { signSession, verifySession } from "@/lib/signed-session"

export const MERCHANT_COOKIE = "rayan_merchant"
export const ADMIN_COOKIE = "rayan_admin"
const MERCHANT_TTL = 60 * 60 * 12
const ADMIN_TTL = 60 * 60 * 12

function cookieOptions(maxAge: number) {
  return { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/", maxAge }
}

export async function startMerchantSession(subscriberId: number | string) {
  const token = await signSession({ kind: "merchant", uid: String(subscriberId) }, MERCHANT_TTL)
  ;(await cookies()).set(MERCHANT_COOKIE, token, cookieOptions(MERCHANT_TTL))
}

export async function endMerchantSession() {
  ;(await cookies()).set(MERCHANT_COOKIE, "", cookieOptions(0))
}

export async function startAdminSession(userId: string | number, role: string) {
  const token = await signSession({ kind: "admin", uid: String(userId), role }, ADMIN_TTL)
  ;(await cookies()).set(ADMIN_COOKIE, token, cookieOptions(ADMIN_TTL))
}

export interface Merchant {
  id: number
  username: string
  full_name: string
  warehouse_name: string | null
}

// التاجر الحالي من الكوكي الموقّع (يُعاد فحص الحساب من قاعدة البيانات في كل طلب)
export async function getCurrentMerchant(): Promise<Merchant | null> {
  const token = (await cookies()).get(MERCHANT_COOKIE)?.value
  const session = await verifySession(token, "merchant")
  if (!session) return null
  const id = Number(session.uid)
  if (!Number.isInteger(id)) return null
  const rows = await sql`
    SELECT id, username, full_name, warehouse_name, is_active FROM subscribers WHERE id = ${id}
  `
  if (rows.length === 0 || !rows[0].is_active) return null
  return {
    id: Number(rows[0].id),
    username: rows[0].username,
    full_name: rows[0].full_name,
    warehouse_name: rows[0].warehouse_name ?? null,
  }
}

export async function isAdminSession(): Promise<{ id: string; role: string } | null> {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value
  const session = await verifySession(token, "admin")
  return session ? { id: session.uid, role: session.role || "user" } : null
}

// يمنع طلبات POST القادمة من مواقع أخرى
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin")
  if (!origin) return true
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host")
  try {
    return new URL(origin).host === host
  } catch {
    return false
  }
}
