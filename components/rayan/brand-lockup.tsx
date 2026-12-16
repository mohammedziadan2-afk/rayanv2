import Image from "next/image"

/** الشعار داخل مربع كحلي محفور، واسم المؤسسة أسفله. */
export function BrandLockup({ size = 104, compact = false }: { size?: number; compact?: boolean }) {
  return (
    <div className="brand-lockup flex flex-col items-center text-center gap-2">
      <Image
        src="/images/logo-tile.svg"
        alt="شعار الريان"
        width={size}
        height={size}
        className="rounded-[22%] shadow-[0_14px_26px_-12px_#0b2540b3]"
        priority
      />
      <div className="leading-tight">
        <div
          className={`font-bold text-[#0b2540] ${compact ? "text-lg" : "text-2xl"}`}
          style={{ fontFamily: "var(--font-amiri), var(--font-cairo), serif" }}
        >
          مؤسسة الريان واريان
        </div>
        <div className="text-xs text-[#8a6410] font-semibold tracking-wide">للشحن والتوصيل</div>
      </div>
    </div>
  )
}
