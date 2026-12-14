"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { DilirikLogo } from "@/components/ui/logo"
import { cn } from "@/lib/utils"
import { LoginLink, PrimaryCta } from "./cta"

const links = [
  { href: "#cara-kerja", label: "Cara kerja" },
  { href: "#surat-lamaran", label: "Surat lamaran" },
  { href: "#interview", label: "Latihan interview" },
  { href: "/pricing", label: "Harga" },
]

const linkClass =
  "inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-ink/80 transition-colors hover:bg-ink/5 hover:text-ink active:bg-ink/10"

export function SiteHeader() {
  const [open, setOpen] = useState(false)
  const toggleRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      setOpen(false)
      toggleRef.current?.focus()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open])

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper">
      <div className="shell flex h-16 items-center justify-between gap-4">
        <Link href="/" aria-label="Dilirik, halaman depan" className="flex min-h-11 items-center gap-2.5">
          <DilirikLogo iconClassName="h-9 w-9" />
          <span className="text-xl font-extrabold tracking-tight max-[359px]:sr-only">Dilirik</span>
        </Link>

        <nav aria-label="Utama" className="hidden items-center gap-1 lg:flex">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className={linkClass}>
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <LoginLink className={cn(linkClass, "hidden lg:inline-flex")} />
          <PrimaryCta size="md" />
          <button
            ref={toggleRef}
            type="button"
            aria-expanded={open}
            aria-controls="menu-mobile"
            onClick={() => setOpen((value) => !value)}
            className={`${linkClass} lg:hidden`}
          >
            {open ? "Tutup" : "Menu"}
          </button>
        </div>
      </div>

      <nav
        id="menu-mobile"
        aria-label="Menu"
        hidden={!open}
        className="shell absolute inset-x-0 top-full border-b border-line bg-paper pt-2 pb-5 shadow-paper lg:hidden"
      >
        <ul>
          {links.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                onClick={() => setOpen(false)}
                className="flex min-h-12 items-center text-lg font-semibold active:text-pen"
              >
                {link.label}
              </Link>
            </li>
          ))}
          <li>
            <LoginLink className="flex min-h-12 items-center text-lg font-semibold active:text-pen" />
          </li>
        </ul>
      </nav>
    </header>
  )
}
