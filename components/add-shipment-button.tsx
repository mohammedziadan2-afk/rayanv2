"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { PackagePlus, Plus } from "lucide-react"
import { ShipmentForm } from "@/components/shipment-form"

interface AddShipmentButtonProps {
  variant?: "default" | "orange"
}

export function AddShipmentButton({ variant = "default" }: AddShipmentButtonProps) {
  const [open, setOpen] = useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {variant === "orange" ? (
          <Button
            size="sm"
            className="gap-1 sm:gap-2 p-2 sm:px-4 bg-gradient-to-r from-[#8a6410] via-[#b98a2b] to-[#C58F2C] hover:brightness-105 text-[#2b1e03] font-bold border-0 shadow-lg hover:shadow-xl transition-all duration-300"
          >
            <PackagePlus className="w-4 h-4 sm:w-5 sm:h-5" />
            <span className="hidden sm:inline">إضافة شحنة جديدة</span>
          </Button>
        ) : (
          <Button
            size="lg"
            variant="default"
            className="gap-2 glass-effect hover:shadow-glow transition-all duration-300 bg-gradient-to-r from-[#8a6410] via-[#b98a2b] to-[#C58F2C] hover:brightness-105 text-[#2b1e03] font-bold border-0 shadow-lg w-full sm:w-auto"
          >
            <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
            <span className="text-sm sm:text-base">إضافة شحنة جديدة</span>
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-[95vw] sm:max-w-3xl max-h-[94dvh] p-4 sm:p-6 overflow-hidden [&>*]:min-w-0">
        <DialogHeader>
          <DialogTitle className="text-lg sm:text-xl">إضافة شحنة جديدة</DialogTitle>
          <DialogDescription className="text-xs sm:text-sm">أدخل تفاصيل الشحنة والمرسل والمستقبل</DialogDescription>
        </DialogHeader>
        <ShipmentForm onSuccess={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}
