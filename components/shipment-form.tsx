"use client"

import type React from "react"
import { CountrySelect } from "@/components/country-select"

import { useState } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import {
  PackagePlus,
  User,
  Phone,
  MapPin,
  FileText,
  DollarSign,
  Weight,
  Globe,
  CalendarIcon,
  TrendingUp,
  CreditCard,
  Banknote,
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { ShipmentInvoice } from "./shipment-invoice"
import { createShipment } from "@/app/actions/shipments"
import { CSRFInput } from "@/components/csrf-input"
import { WizardSteps, type WizardStep } from "@/components/wizard-steps"

export interface Shipment {
  id: string
  trackingNumber: string
  senderName: string
  senderIdNumber: string
  senderPhone: string
  senderAddress: string
  senderCountry: string
  receiverName: string
  receiverPhone: string
  receiverAddress: string
  receiverCountry: string
  description: string
  totalAmount: number
  deposit: number
  amount: number
  weight: number
  receivedDate: string
  status: string
  paymentStatus: string
  createdAt: string
  deletedAt?: string
  notes?: string
  collectionMethod?: string
}

function generateTrackingNumber(): string {
  const prefix = "SH"
  const timestamp = Date.now().toString().slice(-8)
  const random = Math.floor(Math.random() * 1000)
    .toString()
    .padStart(3, "0")
  return `${prefix}${timestamp}${random}`
}

export interface ShipmentFormInitial {
  senderName?: string
  senderIdNumber?: string
  senderPhone?: string
  senderAddress?: string
  senderCountry?: string
  receiverName?: string
  receiverPhone?: string
  receiverAddress?: string
  receiverCountry?: string
  description?: string
  totalAmount?: number | string
  deposit?: number | string
  weight?: number | string
  paymentStatus?: string
  collectionMethod?: string
  notes?: string
}

interface ShipmentFormProps {
  onSuccess?: () => void
  /** بيانات مُعبّأة مسبقاً (لتكرار شحنة موجودة) */
  initialData?: ShipmentFormInitial
}

export function ShipmentForm({ onSuccess, initialData }: ShipmentFormProps) {
  const { toast } = useToast()
  const d = initialData
  const [formData, setFormData] = useState({
    senderName: d?.senderName ?? "",
    senderIdNumber: d?.senderIdNumber ?? "",
    senderPhone: d?.senderPhone ?? "",
    senderAddress: d?.senderAddress ?? "",
    senderCountry: d?.senderCountry ?? "",
    receiverName: d?.receiverName ?? "",
    receiverPhone: d?.receiverPhone ?? "",
    receiverAddress: d?.receiverAddress ?? "",
    receiverCountry: d?.receiverCountry ?? "",
    description: d?.description ?? "",
    totalAmount: d?.totalAmount != null ? String(d.totalAmount) : "",
    deposit: d?.deposit != null ? String(d.deposit) : "0",
    amount: "",
    weight: d?.weight != null ? String(d.weight) : "",
    receivedDate: "",
    status: "pending",
    paymentStatus: d?.paymentStatus ?? "unpaid",
    collectionMethod: d?.collectionMethod ?? "driver",
    notes: d?.notes ?? "",
  })

  const [receivedDate, setReceivedDate] = useState<Date | undefined>(new Date())
  const [showInvoice, setShowInvoice] = useState(false)
  const [savedShipment, setSavedShipment] = useState<Shipment | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.senderName || !formData.receiverName) {
      toast({
        title: "خطأ",
        description: "يرجى إدخال اسم المرسل والمستقبل",
        variant: "destructive",
      })
      return
    }

    if (!formData.totalAmount || Number.parseFloat(formData.totalAmount) < 0) {
      toast({
        title: "خطأ",
        description: "يرجى إدخال المبلغ الكلي للشحنة",
        variant: "destructive",
      })
      return
    }

    if (!formData.weight || Number.parseFloat(formData.weight) <= 0) {
      toast({
        title: "خطأ",
        description: "يرجى إدخال وزن صحيح للشحنة",
        variant: "destructive",
      })
      return
    }

    if (!receivedDate) {
      toast({
        title: "خطأ",
        description: "يرجى اختيار تاريخ الاستلام",
        variant: "destructive",
      })
      return
    }

    setIsSubmitting(true)

    try {
      const form = e.currentTarget as HTMLFormElement
      const formDataObj = new FormData(form)
      const csrfToken = formDataObj.get("csrf_token") as string

      const trackingNumber = generateTrackingNumber()

      const totalAmount = Number.parseFloat(formData.totalAmount) || 0
      const deposit = Number.parseFloat(formData.deposit) || 0
      const remainingAmount = totalAmount - deposit

      const shipmentData = {
        trackingNumber,
        senderName: formData.senderName,
        senderIdNumber: formData.senderIdNumber,
        senderPhone: formData.senderPhone,
        senderAddress: formData.senderAddress,
        senderCountry: formData.senderCountry,
        receiverName: formData.receiverName,
        receiverPhone: formData.receiverPhone,
        receiverAddress: formData.receiverAddress,
        receiverCountry: formData.receiverCountry,
        description: formData.description,
        totalAmount: totalAmount,
        deposit: deposit,
        amount: remainingAmount,
        weight: Number.parseFloat(formData.weight),
        receivedDate: receivedDate.toISOString().split("T")[0],
        status: formData.status,
        paymentStatus: formData.paymentStatus,
        collectionMethod: formData.collectionMethod,
        notes: formData.notes,
      }

      const result = await createShipment(shipmentData, csrfToken)

      if (!result.success) {
        toast({
          title: "خطأ",
          description: result.error || "فشل في حفظ الشحنة",
          variant: "destructive",
        })
        return
      }

      toast({
        title: "نجح",
        description: `تمت إضافة الشحنة بنجاح: ${trackingNumber}`,
        duration: 5000,
      })

      const shipment: Shipment = {
        id: result.data.id,
        trackingNumber: result.data.tracking_number,
        senderName: result.data.sender_name,
        senderIdNumber: result.data.sender_id_number,
        senderPhone: result.data.sender_phone,
        senderAddress: result.data.sender_address,
        senderCountry: result.data.sender_country,
        receiverName: result.data.receiver_name,
        receiverPhone: result.data.receiver_phone,
        receiverAddress: result.data.receiver_address,
        receiverCountry: result.data.receiver_country,
        description: result.data.description,
        totalAmount: result.data.total_amount || result.data.price,
        deposit: result.data.deposit || 0,
        amount: result.data.price,
        weight: result.data.weight,
        receivedDate: result.data.received_date,
        status: result.data.status,
        paymentStatus: result.data.payment_status,
        createdAt: result.data.created_at,
        notes: result.data.notes,
        collectionMethod: result.data.collection_method,
      }

      setSavedShipment(shipment)
      setShowInvoice(true)

      setReceivedDate(new Date())
      setFormData({
        senderName: "",
        senderIdNumber: "",
        senderPhone: "",
        senderAddress: "",
        senderCountry: "",
        receiverName: "",
        receiverPhone: "",
        receiverAddress: "",
        receiverCountry: "",
        description: "",
        totalAmount: "",
        deposit: "0",
        amount: "",
        weight: "",
        receivedDate: "",
        status: "pending",
        paymentStatus: "unpaid",
        collectionMethod: "driver",
        notes: "",
      })

      window.dispatchEvent(new CustomEvent("shipmentsUpdated"))

      onSuccess?.()
    } catch (error) {
      console.error("[v0] Error submitting form:", error)
      if (error instanceof Error && error.message.includes("CSRF")) {
        toast({
          title: "خطأ أمني",
          description: "رمز الحماية غير صحيح. يرجى تحديث الصفحة والمحاولة مرة أخرى",
          variant: "destructive",
        })
      } else {
        toast({
          title: "خطأ",
          description: "حدث خطأ غير متوقع",
          variant: "destructive",
        })
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const setSenderCountry = (val: string) => setFormData((prev) => ({ ...prev, senderCountry: val }))
  const setReceiverCountry = (val: string) => setFormData((prev) => ({ ...prev, receiverCountry: val }))

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }))
  }

  const handleSelectChange = (value: string) => {
    setFormData((prev) => ({
      ...prev,
      status: value,
    }))
  }

  const handlePaymentStatusChange = (value: string) => {
    setFormData((prev) => ({
      ...prev,
      paymentStatus: value,
    }))
  }

  const handleCollectionMethodChange = (value: string) => {
    setFormData((prev) => ({
      ...prev,
      collectionMethod: value,
    }))
  }

  const remaining = ((Number.parseFloat(formData.totalAmount) || 0) - (Number.parseFloat(formData.deposit) || 0)).toFixed(2)

  const senderBox = (
          <div className="space-y-3 p-3 rounded-lg bg-[#f6efdc]/70 min-w-0">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-primary" />
              <h3 className="font-semibold text-foreground">معلومات المرسل</h3>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="senderName">الاسم *</Label>
              <Input id="senderName" name="senderName" value={formData.senderName} onChange={handleChange} placeholder="أدخل اسم المرسل" autoFocus />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="senderIdNumber">رقم الهوية أو جواز السفر</Label>
              <Input id="senderIdNumber" name="senderIdNumber" value={formData.senderIdNumber} onChange={handleChange} placeholder="اختياري" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="senderPhone">رقم الهاتف</Label>
              <Input id="senderPhone" name="senderPhone" value={formData.senderPhone} onChange={handleChange} placeholder="05xxxxxxxx" dir="ltr" inputMode="tel" style={{ textAlign: "right" }} />
            </div>
            <div className="space-y-1.5">
              <Label>الدولة</Label>
              <CountrySelect value={formData.senderCountry} onChange={setSenderCountry} placeholder="اختر دولة المرسل" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="senderAddress">العنوان</Label>
              <Textarea id="senderAddress" name="senderAddress" value={formData.senderAddress} onChange={handleChange} placeholder="أدخل عنوان المرسل" className="min-h-[56px]" rows={2} />
            </div>
          </div>
  )
  const receiverBox = (
          <div className="space-y-3 p-3 rounded-lg bg-[#eef3f8] min-w-0">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-accent" />
              <h3 className="font-semibold text-foreground">معلومات المستقبل</h3>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="receiverName">الاسم *</Label>
              <Input id="receiverName" name="receiverName" value={formData.receiverName} onChange={handleChange} placeholder="أدخل اسم المستقبل" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="receiverPhone">رقم الهاتف</Label>
              <Input id="receiverPhone" name="receiverPhone" value={formData.receiverPhone} onChange={handleChange} placeholder="05xxxxxxxx" dir="ltr" inputMode="tel" style={{ textAlign: "right" }} />
            </div>
            <div className="space-y-1.5">
              <Label>الدولة</Label>
              <CountrySelect value={formData.receiverCountry} onChange={setReceiverCountry} placeholder="اختر دولة المستقبل" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="receiverAddress">العنوان</Label>
              <Textarea id="receiverAddress" name="receiverAddress" value={formData.receiverAddress} onChange={handleChange} placeholder="أدخل عنوان المستقبل" className="min-h-[56px]" rows={2} />
            </div>
          </div>
  )

  const steps: WizardStep[] = [
    {
      title: "المرسل والمستقبل",
      only: "desktop",
      validate: () => (!formData.senderName.trim() || !formData.receiverName.trim() ? "يرجى إدخال اسم المرسل والمستقبل" : null),
      content: (
        <div className="grid gap-4 sm:grid-cols-2">
          {senderBox}
          {receiverBox}
        </div>
      ),
    },
    {
      title: "المرسل",
      only: "mobile",
      validate: () => (!formData.senderName.trim() ? "يرجى إدخال اسم المرسل" : null),
      content: senderBox,
    },
    {
      title: "المستقبل",
      only: "mobile",
      validate: () => (!formData.receiverName.trim() ? "يرجى إدخال اسم المستقبل" : null),
      content: receiverBox,
    },
    {
      title: "التفاصيل والمبالغ",
      validate: () => {
        if (!formData.weight || Number.parseFloat(formData.weight) <= 0) return "يرجى إدخال وزن صحيح للشحنة"
        if (!formData.totalAmount || Number.parseFloat(formData.totalAmount) < 0) return "يرجى إدخال المبلغ الكلي للشحنة"
        return null
      },
      content: (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="description">وصف الشحنة</Label>
              <Textarea id="description" name="description" value={formData.description} onChange={handleChange} placeholder="أدخل وصف محتويات الشحنة" className="min-h-[84px]" autoFocus />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="notes">ملاحظات</Label>
              <Textarea id="notes" name="notes" value={formData.notes} onChange={handleChange} placeholder="أي ملاحظات إضافية" className="min-h-[84px]" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="weight">الوزن (كجم) *</Label>
              <Input id="weight" name="weight" type="number" step="0.01" min="0" inputMode="decimal" value={formData.weight} onChange={handleChange} placeholder="0.00" dir="ltr" style={{ textAlign: "right" }} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="totalAmount">المبلغ الكلي (د.أ) *</Label>
              <Input id="totalAmount" name="totalAmount" type="number" step="0.01" min="0" inputMode="decimal" value={formData.totalAmount} onChange={handleChange} placeholder="0.00" dir="ltr" style={{ textAlign: "right" }} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="deposit">الدفعة (د.أ)</Label>
              <Input id="deposit" name="deposit" type="number" step="0.01" min="0" inputMode="decimal" value={formData.deposit} onChange={handleChange} placeholder="0.00" dir="ltr" style={{ textAlign: "right" }} />
            </div>
            <div className="space-y-1.5">
              <Label>الباقي (د.أ)</Label>
              <Input value={remaining} readOnly tabIndex={-1} className="bg-green-50 border-green-200 font-semibold text-green-700" dir="ltr" style={{ textAlign: "right" }} />
            </div>
          </div>
        </div>
      ),
    },
    {
      title: "الدفع والحفظ",
      validate: () => (!receivedDate ? "يرجى اختيار تاريخ الاستلام" : null),
      content: (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>حالة الدفع *</Label>
            <Select value={formData.paymentStatus} onValueChange={handlePaymentStatusChange}>
              <SelectTrigger className="w-full"><SelectValue placeholder="اختر حالة الدفع" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="paid">مدفوع</SelectItem>
                <SelectItem value="unpaid">غير مدفوع</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>طريقة التحصيل *</Label>
            <Select value={formData.collectionMethod} onValueChange={handleCollectionMethodChange}>
              <SelectTrigger className="w-full"><SelectValue placeholder="اختر طريقة التحصيل" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="driver">يحصلها السائق</SelectItem>
                <SelectItem value="office">حصلت في المكتب</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>تاريخ الاستلام *</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button type="button" variant="outline" className={cn("w-full justify-start gap-2 text-right font-normal", !receivedDate && "text-muted-foreground")}>
                  <CalendarIcon className="w-4 h-4" />
                  {receivedDate ? receivedDate.toLocaleDateString("en-GB") : <span>اختر التاريخ</span>}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar mode="single" selected={receivedDate} onSelect={setReceivedDate} initialFocus />
              </PopoverContent>
            </Popover>
          </div>
          <div className="space-y-1.5">
            <Label>حالة الشحنة *</Label>
            <Select value={formData.status} onValueChange={handleSelectChange}>
              <SelectTrigger className="w-full"><SelectValue placeholder="اختر الحالة" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="pending">قيد الانتظار</SelectItem>
                <SelectItem value="processing">قيد المعالجة</SelectItem>
                <SelectItem value="in-transit">في الطريق</SelectItem>
                <SelectItem value="out-for-delivery">خارج للتوصيل</SelectItem>
                <SelectItem value="delivered">تم التوصيل</SelectItem>
                <SelectItem value="cancelled">ملغي</SelectItem>
                <SelectItem value="returned">مرتجع</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="sm:col-span-2 rounded-lg bg-[#f6efdc]/70 p-3 text-sm space-y-1">
            <div><span className="text-muted-foreground">من:</span> <b>{formData.senderName || "—"}</b> <span className="text-muted-foreground">إلى:</span> <b>{formData.receiverName || "—"}</b></div>
            <div><span className="text-muted-foreground">الوزن:</span> <b>{formData.weight || "0"} كجم</b> · <span className="text-muted-foreground">الكلي:</span> <b>{formData.totalAmount || "0"} د.أ</b> · <span className="text-muted-foreground">الباقي:</span> <b>{remaining} د.أ</b></div>
          </div>
        </div>
      ),
    },
  ]

  return (
    <>
      <WizardSteps
        steps={steps}
        onFinish={handleSubmit}
        onError={(description) => toast({ title: "خطأ", description, variant: "destructive" })}
        isSubmitting={isSubmitting}
        finishLabel="إضافة الشحنة"
      >
        <CSRFInput />
      </WizardSteps>

      {savedShipment && <ShipmentInvoice shipment={savedShipment} open={showInvoice} onOpenChange={setShowInvoice} />}
    </>
  )
}
