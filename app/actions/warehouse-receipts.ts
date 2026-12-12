"use server"

import { sql } from "@/lib/db"
import { isAdminSession } from "@/lib/merchant-auth"
import { ensureSchemaOnce } from "@/lib/merchant-db"
import {
  approveReceipt,
  listReceiptsForAdmin,
  pendingReceiptsCount,
  rejectReceipt,
} from "@/lib/warehouse-receipts"
import { revalidatePath } from "next/cache"

const NEED_LOGIN = "انتهت جلسة الإدارة. سجّل الخروج ثم الدخول من جديد ثم أعد المحاولة."

export async function getReceiptsForReview(status: "pending" | "approved" | "rejected") {
  try {
    await ensureSchemaOnce()
    const admin = await isAdminSession()
    if (!admin) return { success: false, error: NEED_LOGIN, data: [] as any[] }
    const data = await listReceiptsForAdmin(sql as any, status)
    return { success: true, data }
  } catch (e: any) {
    console.error("getReceiptsForReview", e)
    return { success: false, error: "تعذّر تحميل الطلبات", data: [] as any[] }
  }
}

export async function getPendingReceiptsCount() {
  try {
    await ensureSchemaOnce()
    return await pendingReceiptsCount(sql as any)
  } catch {
    return 0
  }
}

export async function approveWarehouseReceipt(id: number) {
  try {
    await ensureSchemaOnce()
    const admin = await isAdminSession()
    if (!admin) return { success: false, error: NEED_LOGIN }
    const r = await approveReceipt(sql as any, Number(id), admin.id)
    revalidatePath("/warehouse")
    return r.ok ? { success: true } : { success: false, error: r.error }
  } catch (e: any) {
    console.error("approveWarehouseReceipt", e)
    return { success: false, error: "حدث خطأ أثناء الاعتماد" }
  }
}

export async function rejectWarehouseReceipt(id: number, reason?: string) {
  try {
    await ensureSchemaOnce()
    const admin = await isAdminSession()
    if (!admin) return { success: false, error: NEED_LOGIN }
    const r = await rejectReceipt(sql as any, Number(id), admin.id, reason)
    return r.ok ? { success: true } : { success: false, error: r.error }
  } catch (e: any) {
    console.error("rejectWarehouseReceipt", e)
    return { success: false, error: "حدث خطأ أثناء الرفض" }
  }
}
