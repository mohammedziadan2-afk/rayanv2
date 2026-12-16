"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Boxes, CheckCircle2, ClipboardCheck, LogOut, Package, PackageCheck, Truck, Warehouse } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"

const STAGES = [
  "استلام الشحنة",
  "تحضير الشحنة للتصدير",
  "الشحنة قيد التصدير لدولة المستلم",
  "وصول الشحنة إلى مركز التوزيع",
  "تم تسليم الشحنة بنجاح",
]

interface Me {
  merchant: { id: number; full_name: string; warehouse_name: string | null }
  stats: { shipments: number; delivered: number; pending_receipts: number }
}
interface ShipmentRow {
  id: number
  tracking_number: string
  receiver_name: string
  receiver_address: string
  total_amount: number | string | null
  delivery_status: string
  current_tracking_stage: number | null
  created_at: string
  issue_note: string | null
}
interface Item {
  id: number
  item_name: string
  unit: string | null
  received_quantity: number | string
  delivered_quantity: number | string
  quantity: number | string
  pending_quantity: number | string
}
interface Receipt {
  id: number
  item_name: string
  quantity: number | string
  note: string | null
  status: "pending" | "approved" | "rejected"
  review_note: string | null
  created_at: string
}

const STATUS_LABEL: Record<Receipt["status"], string> = {
  pending: "بانتظار اعتماد الإدارة",
  approved: "معتمد",
  rejected: "مرفوض",
}
const STATUS_CLASS: Record<Receipt["status"], string> = {
  pending: "bg-amber-500/15 text-amber-700 border-amber-500/40",
  approved: "bg-green-500/15 text-green-700 border-green-500/40",
  rejected: "bg-red-500/15 text-red-700 border-red-500/40",
}

function greeting() {
  const h = new Date().getHours()
  if (h < 5) return "مساء الخير"
  if (h < 12) return "صباح الخير"
  if (h < 18) return "نهارك سعيد"
  return "مساء الخير"
}

function stageOf(s: ShipmentRow) {
  if (s.delivery_status === "delivered") return 5
  return Math.min(5, Math.max(1, Number(s.current_tracking_stage) || 1))
}

export default function MerchantPage() {
  const router = useRouter()
  const [me, setMe] = useState<Me | null>(null)
  const [tab, setTab] = useState<"shipments" | "warehouse">("shipments")
  const [shipments, setShipments] = useState<ShipmentRow[]>([])
  const [items, setItems] = useState<Item[]>([])
  const [receipts, setReceipts] = useState<Receipt[]>([])
  const [loading, setLoading] = useState(true)
  const [target, setTarget] = useState<Item | null>(null)
  const [qty, setQty] = useState("")
  const [note, setNote] = useState("")
  const [formError, setFormError] = useState("")
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState("")

  const loadAll = useCallback(async () => {
    const meRes = await fetch("/api/merchant/me", { cache: "no-store" })
    if (meRes.status === 401) {
      router.replace("/subscriber-login")
      return
    }
    const meData: Me = await meRes.json()
    setMe(meData)
    const [shRes, whRes] = await Promise.all([
      fetch("/api/merchant/shipments", { cache: "no-store" }),
      fetch("/api/merchant/warehouse", { cache: "no-store" }),
    ])
    if (shRes.ok) setShipments((await shRes.json()).shipments || [])
    if (whRes.ok) {
      const wh = await whRes.json()
      setItems(wh.items || [])
      setReceipts(wh.receipts || [])
    }
    setLoading(false)
  }, [router])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  const logout = async () => {
    await fetch("/api/merchant/logout", { method: "POST" })
    router.replace("/subscriber-login")
  }

  const available = (it: Item) => Math.max(0, Number(it.quantity) - Number(it.pending_quantity))

  const openForm = (it: Item) => {
    setTarget(it)
    setQty("")
    setNote("")
    setFormError("")
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!target) return
    const n = Number(qty)
    if (!Number.isFinite(n) || n <= 0) return setFormError("أدخل كمية صحيحة أكبر من صفر")
    if (n > available(target)) return setFormError(`الكمية أكبر من المتاح (${available(target)})`)
    setSaving(true)
    setFormError("")
    const res = await fetch("/api/merchant/warehouse/receipts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ item_id: target.id, quantity: n, note }),
    })
    const data = await res.json().catch(() => ({}))
    setSaving(false)
    if (res.status === 401) return router.replace("/subscriber-login")
    if (!res.ok) return setFormError(data.error || "تعذّر إرسال الطلب")
    setTarget(null)
    setToast("تم إرسال الطلب إلى الإدارة. ستُطرح الكمية من المستودع بعد اعتمادها.")
    setTimeout(() => setToast(""), 6000)
    loadAll()
  }

  const stats = useMemo(() => me?.stats, [me])

  if (loading || !me) {
    return (
      <div className="min-h-screen grid place-items-center bg-background" dir="rtl">
        <p className="text-muted-foreground">جاري التحميل...</p>
      </div>
    )
  }

  const hasWarehouse = !!me.merchant.warehouse_name

  return (
    <div className="min-h-screen bg-background pb-16" dir="rtl">
      <header className="sticky top-0 z-40 border-b border-border bg-card/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
          <Link href="/" className="shrink-0">
            <Image src="/images/logo-tile.svg" alt="شعار الريان" width={40} height={40} className="rounded-xl" />
          </Link>
          <p className="min-w-0 flex-1 truncate font-bold">الريان واريان · بوابة التجار</p>
          <Button variant="outline" size="sm" className="gap-1" onClick={logout}>
            <LogOut className="h-4 w-4" /> خروج
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-5 px-4 py-6">
        {/* واجهة الترحيب */}
        <section className="rounded-[26px] border border-border bg-gradient-to-br from-[#fffdf8] to-[#f3ead4] shadow-[0_18px_40px_-24px_#6b4e0f66] p-6 sm:p-8">
          <p className="text-sm text-muted-foreground">{greeting()}</p>
          <h1 className="mt-1 text-2xl font-extrabold sm:text-4xl">
            أهلاً بك، <span className="text-primary">{me.merchant.full_name}</span>
          </h1>
          <p className="mt-2 text-muted-foreground">
            من هنا تتابع شحناتك{hasWarehouse ? " وتسجّل ما استلمته من مستودعك" : ""}. شكرًا لثقتك بمؤسسة الريان واريان.
          </p>
          <div className="mt-5 grid grid-cols-3 gap-3">
            <Stat icon={<Package className="h-5 w-5" />} label="شحناتي" value={stats?.shipments ?? 0} />
            <Stat icon={<CheckCircle2 className="h-5 w-5" />} label="تم تسليمها" value={stats?.delivered ?? 0} />
            <Stat icon={<ClipboardCheck className="h-5 w-5" />} label="بانتظار الاعتماد" value={stats?.pending_receipts ?? 0} />
          </div>
        </section>

        {toast && (
          <div role="status" className="rounded-lg border border-green-500/40 bg-green-500/10 px-4 py-3 text-sm text-green-700">
            {toast}
          </div>
        )}

        <div className="flex gap-2">
          <Button variant={tab === "shipments" ? "default" : "outline"} className="gap-2" onClick={() => setTab("shipments")}>
            <Truck className="h-4 w-4" /> شحناتي
          </Button>
          <Button variant={tab === "warehouse" ? "default" : "outline"} className="gap-2" onClick={() => setTab("warehouse")}>
            <Warehouse className="h-4 w-4" /> مستودعي
          </Button>
        </div>

        {tab === "shipments" && (
          <section className="space-y-3">
            {shipments.length === 0 ? (
              <Card>
                <CardContent className="py-10 text-center text-muted-foreground">
                  لا توجد شحنات مضافة لحسابك حتى الآن. ستظهر هنا عندما تضيفها الإدارة.
                </CardContent>
              </Card>
            ) : (
              shipments.map((s) => {
                const stage = stageOf(s)
                return (
                  <Card key={s.id}>
                    <CardContent className="space-y-3 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="font-mono text-lg font-bold" dir="ltr">
                            {s.tracking_number}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            المستلم: {s.receiver_name}
                            {s.receiver_address ? ` · ${s.receiver_address}` : ""}
                          </p>
                        </div>
                        <span className="rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                          {STAGES[stage - 1]}
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
                        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${stage * 20}%` }} />
                      </div>
                      {s.issue_note && <p className="rounded-md bg-amber-500/10 px-3 py-2 text-sm text-amber-700">ملاحظة: {s.issue_note}</p>}
                      <p className="text-end text-sm text-muted-foreground">{new Date(s.created_at).toLocaleDateString("ar-EG")}</p>
                    </CardContent>
                  </Card>
                )
              })
            )}
          </section>
        )}

        {tab === "warehouse" && (
          <section className="space-y-4">
            {!hasWarehouse ? (
              <Card>
                <CardContent className="py-10 text-center text-muted-foreground">
                  لم يُربط حسابك بمستودع بعد. تواصل مع الإدارة لربطه.
                </CardContent>
              </Card>
            ) : (
              <>
                <div className="flex items-center gap-2 text-lg font-bold">
                  <Boxes className="h-5 w-5 text-primary" /> {me.merchant.warehouse_name}
                </div>
                {items.length === 0 ? (
                  <Card>
                    <CardContent className="py-10 text-center text-muted-foreground">لا توجد أصناف في هذا المستودع حاليًا.</CardContent>
                  </Card>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {items.map((it) => {
                      const avail = available(it)
                      const pend = Number(it.pending_quantity)
                      return (
                        <Card key={it.id}>
                          <CardContent className="space-y-3 p-4">
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-lg font-bold">{it.item_name}</p>
                              {it.unit && <span className="text-xs text-muted-foreground">{it.unit}</span>}
                            </div>
                            <div className="grid grid-cols-3 gap-2 text-center text-sm">
                              <Cell label="المستلم" value={it.received_quantity} />
                              <Cell label="المُسلَّم" value={it.delivered_quantity} />
                              <Cell label="المتبقي" value={it.quantity} strong />
                            </div>
                            {pend > 0 && <p className="text-xs text-amber-700">منها {pend} بانتظار اعتماد الإدارة</p>}
                            <Button className="w-full gap-2" disabled={avail <= 0} onClick={() => openForm(it)}>
                              <PackageCheck className="h-4 w-4" /> تسجيل استلام
                            </Button>
                          </CardContent>
                        </Card>
                      )
                    })}
                  </div>
                )}

                <h2 className="pt-2 text-lg font-bold">طلبات الاستلام السابقة</h2>
                {receipts.length === 0 ? (
                  <p className="text-sm text-muted-foreground">لم تسجّل أي استلام بعد.</p>
                ) : (
                  <div className="space-y-2">
                    {receipts.map((r) => (
                      <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-4 py-3">
                        <div>
                          <p className="font-semibold">
                            {r.item_name} <span className="text-primary">× {Number(r.quantity)}</span>
                          </p>
                          <p className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleString("ar-EG")}</p>
                          {r.status === "rejected" && r.review_note && <p className="text-xs text-red-700">السبب: {r.review_note}</p>}
                        </div>
                        <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${STATUS_CLASS[r.status]}`}>{STATUS_LABEL[r.status]}</span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>
        )}
      </main>

      <Dialog open={!!target} onOpenChange={(o) => !o && setTarget(null)}>
        <DialogContent dir="rtl" className="max-w-md">
          <DialogHeader>
            <DialogTitle>تسجيل استلام: {target?.item_name}</DialogTitle>
            <DialogDescription>
              أدخل الكمية التي استلمتها فقط. المتاح للتسجيل: {target ? available(target) : 0}. تبقى الكمية في المستودع كما هي حتى تعتمد الإدارة طلبك.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="qty">الكمية المستلمة</Label>
              <Input id="qty" type="number" inputMode="decimal" min="0" step="any" value={qty} onChange={(e) => setQty(e.target.value)} autoFocus required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="note">ملاحظة (اختياري)</Label>
              <Input id="note" value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} />
            </div>
            {formError && <p className="text-sm text-red-600">{formError}</p>}
            <div className="flex gap-2">
              <Button type="submit" className="flex-1" disabled={saving}>
                {saving ? "جاري الإرسال..." : "إرسال للإدارة"}
              </Button>
              <Button type="button" variant="outline" onClick={() => setTarget(null)}>
                إلغاء
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <div className="rounded-xl border border-border bg-card/70 p-3 text-center">
      <div className="mx-auto mb-1 grid h-8 w-8 place-items-center rounded-lg bg-primary/10 text-primary">{icon}</div>
      <p className="text-2xl font-extrabold">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  )
}

function Cell({ label, value, strong }: { label: string; value: number | string; strong?: boolean }) {
  return (
    <div className={`rounded-lg px-2 py-2 ${strong ? "bg-primary/10 text-primary" : "bg-muted"}`}>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-base font-bold">{Number(value)}</p>
    </div>
  )
}
