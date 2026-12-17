"use client"

import { useEffect } from "react"

const SEL = '[data-slot="card"], .rn .h-svc, .rn .h-cc, .rn .h-pt, .rn .h-step, .rn .h-photos figure, .rn .t-card'

/**
 * حركة ظهور تدريجي للبطاقات في كل الصفحات: البطاقات التي تحت حدود الشاشة تظهر بحركة عند الوصول إليها.
 * لا تمسّ ما هو ظاهر أصلًا، ولا الفواتير والنوافذ، وتُظهر كل شيء عند الطباعة.
 */
export function PageMotion() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return
    const seen = new WeakSet<Element>()
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => {
        if (e.isIntersecting) { (e.target as HTMLElement).classList.add("rv-in"); io.unobserve(e.target) }
      }),
      { threshold: 0.08 },
    )
    const scan = () => {
      document.querySelectorAll<HTMLElement>(SEL).forEach((el, i) => {
        if (seen.has(el)) return
        seen.add(el)
        if (el.closest(".paper, [role='dialog'], [data-radix-popper-content-wrapper], [data-state='open'][role]")) return
        const r = el.getBoundingClientRect()
        if (r.height === 0 || r.top < innerHeight * 0.95) return
        el.style.setProperty("--rv-d", `${(i % 4) * 70}ms`)
        el.classList.add("rv-pre")
        io.observe(el)
      })
    }
    let t: ReturnType<typeof setTimeout> | undefined
    const mo = new MutationObserver(() => { clearTimeout(t); t = setTimeout(scan, 120) })
    mo.observe(document.body, { childList: true, subtree: true })
    scan()
    const reveal = () => document.querySelectorAll(".rv-pre").forEach((e) => e.classList.add("rv-in"))
    addEventListener("beforeprint", reveal)
    return () => { mo.disconnect(); io.disconnect(); removeEventListener("beforeprint", reveal) }
  }, [])
  return null
}
