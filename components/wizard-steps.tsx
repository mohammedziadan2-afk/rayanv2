"use client"

import type React from "react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { ArrowLeft, ArrowRight, Check } from "lucide-react"
import { cn } from "@/lib/utils"

export interface WizardStep {
  title: string
  content: React.ReactNode
  /** يرجع نص الخطأ إن كانت الخطوة غير مكتملة، أو null */
  validate?: () => string | null
}

interface WizardStepsProps {
  steps: WizardStep[]
  /** يُستدعى عند الضغط على الحفظ في الخطوة الأخيرة */
  onFinish: (e: React.FormEvent<HTMLFormElement>) => void | Promise<void>
  onError?: (message: string) => void
  onCancel?: () => void
  finishLabel?: string
  finishingLabel?: string
  isSubmitting?: boolean
  children?: React.ReactNode // حقول مخفية دائمة (مثل رمز الحماية)
}

/**
 * معالج خطوات داخل نافذة حوار: لا تمرير للأسفل، كل خطوة تُعرض وحدها.
 * Enter ينقل للخطوة التالية، وفي الأخيرة يحفظ. تُرسم الخطوة الحالية فقط فيبقى الإدخال سريعاً.
 */
export function WizardSteps({
  steps,
  onFinish,
  onError,
  onCancel,
  finishLabel = "حفظ",
  finishingLabel = "جاري الحفظ...",
  isSubmitting,
  children,
}: WizardStepsProps) {
  const [index, setIndex] = useState(0)
  const last = index === steps.length - 1
  const current = steps[index]

  const check = () => {
    const msg = current.validate?.() ?? null
    if (msg) onError?.(msg)
    return !msg
  }

  const next = () => {
    if (check()) setIndex((i) => Math.min(i + 1, steps.length - 1))
  }

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!last) return next()
    if (!check()) return
    return onFinish(e)
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      {children}

      <ol className="flex items-center gap-2" aria-label="خطوات الإدخال">
        {steps.map((s, i) => (
          <li key={s.title} className="flex flex-1 items-center gap-2 min-w-0">
            <span
              className={cn(
                "grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold transition-colors",
                i < index && "bg-[#0b2540] text-[#fffdf8]",
                i === index && "bg-[#f3d98b] text-[#0b2540] ring-2 ring-[#b98a2b]/40",
                i > index && "bg-muted text-muted-foreground",
              )}
            >
              {i < index ? <Check className="h-3.5 w-3.5" /> : i + 1}
            </span>
            <span className={cn("truncate text-xs sm:text-sm", i === index ? "font-bold" : "text-muted-foreground")}>
              {s.title}
            </span>
            {i < steps.length - 1 && <span className="h-px flex-1 bg-border" />}
          </li>
        ))}
      </ol>

      <div key={index} className="min-h-[260px] max-h-[58vh] overflow-y-auto px-0.5 animate-in fade-in-0 duration-150">
        {current.content}
      </div>

      <div className="flex items-center justify-between gap-3 border-t pt-4">
        {index > 0 ? (
          <Button type="button" variant="outline" onClick={() => setIndex(index - 1)} disabled={isSubmitting}>
            <ArrowRight className="h-4 w-4" />
            السابق
          </Button>
        ) : onCancel ? (
          <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
            إلغاء
          </Button>
        ) : (
          <span />
        )}

        {last ? (
          <Button type="submit" disabled={isSubmitting} className="min-w-28">
            {isSubmitting ? finishingLabel : finishLabel}
          </Button>
        ) : (
          <Button type="submit" className="min-w-28">
            التالي
            <ArrowLeft className="h-4 w-4" />
          </Button>
        )}
      </div>
    </form>
  )
}
