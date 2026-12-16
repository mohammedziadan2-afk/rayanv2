"use client"

import { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Home, LayoutDashboard } from "lucide-react"

/** صفحات لها رأس خاص بها أو لا تحتاج أزرار تنقّل. */
const SKIP = ["/", "/login", "/subscriber-login", "/merchant", "/track-shipment", "/customers", "/admin", "/customer-track", "/request-shipping"]

/**
 * يضيف أزرار تنقّل موحّدة (الإدارة، الرئيسية) إلى رأس الصفحة الداخلي
 * إذا كان الرأس بلا أي أزرار.
 */
export function HeaderActions() {
  const pathname = usePathname()
  const [host, setHost] = useState<HTMLElement | null>(null)

  useEffect(() => {
    setHost(null)
    if (SKIP.includes(pathname) || pathname.startsWith("/invoices") || pathname.startsWith("/subscriber/")) return
    let tries = 0
    const find = () => {
      const header = document.querySelector("header")
      if (!header || header.classList.contains("nav")) {
        if (tries++ < 10) timer = window.setTimeout(find, 150)
        return
      }
      const interactive = header.querySelectorAll("button, a[href]")
      const onlyLogo = Array.from(interactive).every((el) => el.querySelector("img[src*='logo']") && !el.textContent?.trim())
      if (interactive.length > 0 && !onlyLogo) return
      const box = document.createElement("div")
      box.className = "hdr-actions"
      header.classList.add("has-actions")
      header.appendChild(box)
      setHost(box)
    }
    let timer = window.setTimeout(find, 100)
    return () => {
      window.clearTimeout(timer)
      document.querySelectorAll("header .hdr-actions").forEach((n) => n.remove())
      document.querySelectorAll("header.has-actions").forEach((n) => n.classList.remove("has-actions"))
    }
  }, [pathname])

  if (!host) return null
  return createPortal(
    <>
      <Link href="/admin">
        <LayoutDashboard className="w-4 h-4" />
        <span>الإدارة</span>
      </Link>
      <Link href="/">
        <Home className="w-4 h-4" />
        <span>الرئيسية</span>
      </Link>
    </>,
    host,
  )
}
