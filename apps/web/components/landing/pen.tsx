"use client"

import { useRef, type ReactNode } from "react"
import { useInView } from "framer-motion"
import { cn } from "@/lib/utils"

/** Skor yang ditulis dan dilingkari pena merah, seperti nilai di kertas ujian. */
export function PenScore({ score, className }: { score: number; className?: string }) {
  return (
    <span className={cn("relative inline-flex flex-col items-center px-7 py-4 text-pen", className)}>
      <svg
        aria-hidden
        viewBox="0 0 200 150"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full overflow-visible"
        fill="none"
      >
        <path
          d="M138 14C86 2 22 22 14 72c-7 46 46 66 96 62 52-4 82-34 78-70C184 26 134 8 84 18"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
          pathLength={1}
          className="pen-stroke"
        />
      </svg>
      <span className="scrawl text-7xl leading-[0.8] font-bold">{score}</span>
      <span className="scrawl text-lg leading-none font-bold">dari 100</span>
    </span>
  )
}

/** Stabilo kuning yang tersapu saat teksnya masuk layar, untuk menandai angka. */
export function MarkerInView({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null)
  const inView = useInView(ref, { once: true, margin: "0px 0px -25% 0px" })
  return (
    <mark ref={ref} className="marker text-ink" data-on={inView}>
      {children}
    </mark>
  )
}
