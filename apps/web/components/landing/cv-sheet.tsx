import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import { sampleRewrite } from "./sample"

export type CvMarks = {
  /** Stabilo pada bukti yang cocok dengan syarat lowongan. */
  evidence?: boolean
  /** Coretan pena pada gap. */
  gaps?: boolean
  /** Kalimat lemah sudah diganti versi barunya. */
  rewritten?: boolean
}

function Marker({ on, children }: { on?: boolean; children: ReactNode }) {
  return (
    <span className="marker" data-on={Boolean(on)}>
      {children}
    </span>
  )
}

/** Lembar CV contoh: benda yang dibaca, ditandai, dan direvisi sepanjang halaman. */
export function CvSheet({ evidence, gaps, rewritten, className }: CvMarks & { className?: string }) {
  const swap = "col-start-1 row-start-1 transition-opacity duration-500"
  return (
    <div
      className={cn(
        "rounded-sm border border-line bg-panel p-5 text-[0.8125rem] leading-relaxed text-ink shadow-lift sm:p-7 sm:text-sm",
        className
      )}
    >
      <p className="text-xl font-extrabold tracking-tight sm:text-2xl">Nadia Prameswari</p>
      <p className="text-ink/75">Staf media sosial, Bandung</p>

      <p className="mt-4 border-b border-line pb-1 font-bold sm:mt-6">Pengalaman</p>
      <p className="mt-2 font-semibold">Staf Media Sosial, Kedai Lentera</p>
      <ul className="mt-1 list-disc space-y-1.5 pl-4">
        <li>
          <Marker on={evidence}>Mengelola akun Instagram dan TikTok</Marker>, lima posting per minggu.
        </li>
        <li>
          <Marker on={evidence}>Menulis caption dan naskah video</Marker> pendek.
        </li>
        <li>
          <span className="grid">
            <span
              className={cn(
                swap,
                "underline decoration-transparent decoration-wavy decoration-2 underline-offset-4",
                gaps && !rewritten && "decoration-pen",
                rewritten && "opacity-0"
              )}
            >
              {sampleRewrite.before}
            </span>
            <span className={cn(swap, !rewritten && "opacity-0")}>
              <Marker on={rewritten}>{sampleRewrite.after}</Marker>
            </span>
          </span>
        </li>
      </ul>
      <p
        className={cn(
          "scrawl -mt-5 text-right text-lg leading-tight font-bold text-pen transition-opacity duration-500 sm:text-xl",
          gaps && !rewritten ? "opacity-100" : "opacity-0"
        )}
      >
        ini analisis, tapi tidak disebut
      </p>

      <p className="mt-3 border-b border-line pb-1 font-bold">Keahlian</p>
      <p className="mt-2">
        <Marker on={evidence}>Canva</Marker>, CapCut, Meta Business Suite
      </p>
      <p
        className={cn(
          "scrawl mt-1 text-lg leading-tight font-bold text-pen transition-opacity duration-500 sm:text-xl",
          gaps ? "opacity-100" : "opacity-0"
        )}
      >
        SEO memang belum ada
      </p>
    </div>
  )
}
