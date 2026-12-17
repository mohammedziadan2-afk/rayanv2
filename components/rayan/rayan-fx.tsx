"use client"

import { useEffect } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Home, MapPin, Package, Store, User } from "lucide-react"

/** شريط تقدّم التمرير + ظهور تدريجي + لمعان البطاقات تحت المؤشر (الصفحات العامة) */
export function RayanFx() {
  useEffect(() => {
    const bar = document.getElementById("b1-prog")
    const onScroll = () => {
      if (!bar) return
      const h = document.documentElement
      bar.style.width = `${(h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)) * 100}%`
    }
    onScroll()
    addEventListener("scroll", onScroll, { passive: true })

    const els = Array.from(document.querySelectorAll<HTMLElement>(".b1-rv:not(.in)"))
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target) } }),
      { threshold: 0.15 },
    )
    els.forEach((el) => io.observe(el))

    const move = (e: MouseEvent) => {
      const c = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-spot]")
      if (!c) return
      const r = c.getBoundingClientRect()
      c.style.setProperty("--mx", `${e.clientX - r.left}px`)
      c.style.setProperty("--my", `${e.clientY - r.top}px`)
    }
    addEventListener("mousemove", move)
    return () => { removeEventListener("scroll", onScroll); removeEventListener("mousemove", move); io.disconnect() }
  }, [])
  return <div id="b1-prog" className="b1-prog" aria-hidden="true" />
}

/** شريط تنقل سفلي للجوال في الصفحات العامة */
export function MobileTabbar() {
  const path = usePathname()
  const on = (p: string) => (p === "/" ? path === "/" : path.startsWith(p))
  return (
    <div className="b1-tabbar" role="navigation" aria-label="تنقل سريع">
      <Link href="/" className={on("/") ? "on" : ""}><Home /><span>الرئيسية</span></Link>
      <Link href="/track-shipment" className={on("/track-shipment") ? "on" : ""}><MapPin /><span>تتبع</span></Link>
      <Link href="/request-shipping" className="main" aria-label="طلب شحن"><Package /></Link>
      <Link href="/subscriber-login" className={on("/subscriber-login") ? "on" : ""}><Store /><span>التجار</span></Link>
      <Link href="/customers" className={on("/customers") ? "on" : ""}><User /><span>حسابي</span></Link>
    </div>
  )
}
