"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { ArrowRight, Check, X, ClipboardCheck, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  approveWarehouseReceipt,
  getReceiptsForReview,
  rejectWarehouseReceipt,
} from "@/app/actions/warehouse-receipts"

type Tab = "pending" | "approved" | "rejected"
const TABS: { id: Tab; label: string }[] = [
  { id: "pending", label: "بانتظار الاعتماد" },
  { id: "approved", label: "معتمدة" },
  { id: "rejected", label: "مرفوضة" },
]

export default function WarehouseReceiptsPage() {
  const [tab, setTab] = useState<Tab>("pending")
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState<number | null>(null)
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    const r = await getReceiptsForReview(tab)
    if (!r.success) setMessage({ type: "err", text: r.error || "تعذّر التحميل" })
    setRows(r.data || [])
    setLoading(false)
  }, [tab])

  useEffect(() => {
    load()
  }, [load])

  const approve = async (id: number) => {
    setBusy(id)
    setMessage(null)
    const r = await approveWarehouseReceipt(id)
    setMessage(r.success ? { type: "ok", text: "تم الاعتماد وطُرحت الكمية من المستودع" } : { type: "err", text: r.error || "فشل الاعتماد" })
    setBusy(null)
    load()
  }

  const reject = async (id: number) => {
    const reason = window.prompt("سبب الرفض (اختياري)") ?? null
    if (reason === null) return
    setBusy(id)
    setMessage(null)
    const r = await rejectWarehouseReceipt(id, reason)
    setMessage(r.success ? { type: "ok", text: "تم رفض الطلب" } : { type: "err", text: r.error || "فشل الرفض" })
    setBusy(null)
    load()
  }

  return (
    <div className="min-h-screen bg-background pb-16" dir="rtl">
      <header className="sticky top-0 z-40 border-b border-border bg-card/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
          <Link href="/admin">
            <Button variant="ghost" size="icon" aria-label="رجوع">
              <ArrowRight className="h-5 w-5" />
            </Button>
          </Link>
          <ClipboardCheck className="h-6 w-6 text-primary" />
          <div className="min-w-0 flex-1">
            <h1 className="text-lg font-bold">استلامات التجار من المستودع</h1>
            <p className="text-xs text-muted-foreground">راجع ما سجّله التجار، وعند الاعتماد تُطرح الكمية من الصنف</p>
          </div>
          <Button variant="outline" size="icon" onClick={load} aria-label="تحديث">
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-4 px-4 py-5">
        <div className="flex gap-2 overflow-x-auto">
          {TABS.map((t) => (
            <Button key={t.id} variant={tab === t.id ? "default" : "outline"} size="sm" onClick={() => setTab(t.id)}>
              {t.label}
            </Button>
          ))}
        </div>

        {message && (
          <div
            role="status"
            className={`rounded-lg border px-4 py-3 text-sm ${
              message.type === "ok" ? "border-green-500/40 bg-green-500/10 text-green-700" : "border-red-500/40 bg-red-500/10 text-red-700"
            }`}
          >
            {message.text}
          </div>
        )}

        {loading ? (
          <p className="py-10 text-center text-muted-foreground">جاري التحميل...</p>
        ) : rows.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-muted-foreground">لا توجد طلبات في هذه القائمة</CardContent>
          </Card>
        ) : (
          rows.map((r) => {
            const qty = Number(r.quantity)
            const cur = Number(r.current_quantity)
            const short = tab === "pending" && qty > cur
            return (
              <Card key={r.id}>
                <CardContent className="space-y-3 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-base font-bold">
                        {r.item_name} <span className="text-primary">× {qty}</span> {r.unit || ""}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        التاجر: {r.merchant_name || "—"}
                        {r.company_name ? ` (${r.company_name})` : ""} · المستودع: {r.warehouse_name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(r.created_at).toLocaleString("ar-EG")}
                      </p>
                    </div>
                    <div className="text-end text-sm">
                      <p>
                        المتوفر الآن: <b>{cur}</b>
                      </p>
                      {tab === "pending" && !short && <p className="text-muted-foreground">بعد الاعتماد: {cur - qty}</p>}
                      {short && <p className="font-semibold text-red-600">الكمية المتوفرة أقل من المطلوبة</p>}
                    </div>
                  </div>
                  {r.note && <p className="rounded-md bg-muted px-3 py-2 text-sm">ملاحظة التاجر: {r.note}</p>}
                  {r.review_note && <p className="text-sm text-muted-foreground">سبب الرفض: {r.review_note}</p>}
                  {tab === "pending" && (
                    <div className="flex gap-2">
                      <Button className="flex-1 gap-1" disabled={busy === r.id || short} onClick={() => approve(r.id)}>
                        <Check className="h-4 w-4" /> اعتماد
                      </Button>
                      <Button variant="outline" className="flex-1 gap-1" disabled={busy === r.id} onClick={() => reject(r.id)}>
                        <X className="h-4 w-4" /> رفض
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            )
          })
        )}
      </main>
    </div>
  )
}
