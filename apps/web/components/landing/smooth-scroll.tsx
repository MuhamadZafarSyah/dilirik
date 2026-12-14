"use client"

import { useEffect } from "react"
import Lenis from "lenis"

/** Memperhalus roda mouse untuk bagian yang digerakkan scroll. Dimatikan saat reduced motion. */
export function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const lenis = new Lenis({ autoRaf: true, anchors: true, lerp: 0.14 })
    return () => lenis.destroy()
  }, [])
  return null
}
