"use client"

import { FiCheck } from "react-icons/fi"
import { cn } from "@/lib/utils"

export type QuestStop = {
  label: string
  /** Yang sudah dipilih di tahap ini, ditulis di bawah titiknya seperti isi slot. */
  value?: string | null
}

/**
 * Jalur misi tiga tahap. Titik yang sudah dilewati bisa diklik untuk kembali,
 * dan pilihan di tiap tahap tertulis di bawahnya, jadi jalurnya sekaligus
 * ringkasan bekal yang dibawa ke ruang interview.
 */
export function QuestTrack({
  stops,
  current,
  onJump,
  lang,
}: {
  stops: QuestStop[]
  /** Tahap aktif, mulai dari 1. */
  current: number
  onJump: (step: number) => void
  lang: "id" | "en"
}) {
  const fill = ((current - 1) / (stops.length - 1)) * 100
  return (
    <nav aria-label={lang === "id" ? "Tahap persiapan" : "Setup steps"}>
      <ol className="relative grid grid-cols-3">
        {/* Garis jalur di belakang titik: abu-abu, lalu tinta sejauh tahap yang sudah dilewati. */}
        <span aria-hidden className="absolute top-5 right-[16.66%] left-[16.66%] h-1 rounded-full bg-line">
          <span
            className="block h-full rounded-full bg-ink transition-[width] duration-500 ease-out motion-reduce:transition-none"
            style={{ width: `${fill}%` }}
          />
        </span>
        {stops.map((stop, index) => {
          const step = index + 1
          const done = step < current
          const active = step === current
          return (
            <li key={stop.label} className="relative flex flex-col items-center px-1 text-center">
              <button
                type="button"
                disabled={!done}
                onClick={() => onJump(step)}
                aria-current={active ? "step" : undefined}
                aria-label={
                  done
                    ? `${stop.label}: ${stop.value ?? ""}. ${lang === "id" ? "Ubah pilihan" : "Change"}`
                    : stop.label
                }
                className={cn(
                  "relative grid size-11 place-items-center rounded-full border-2 text-base font-extrabold transition-colors",
                  done && "cursor-pointer border-ink bg-ink text-paper hover:bg-yellow hover:text-ink",
                  active && "border-ink bg-yellow text-ink shadow-paper",
                  !done && !active && "border-line bg-panel text-muted"
                )}
              >
                {done ? <FiCheck className="size-5" aria-hidden /> : step}
                {active && (
                  <span
                    aria-hidden
                    className="absolute inset-0 rounded-full border-2 border-ink motion-safe:animate-ping motion-safe:[animation-duration:1.8s]"
                  />
                )}
              </button>
              <span className={cn("mt-2 text-sm font-bold", active || done ? "text-ink" : "text-muted")}>
                {stop.label}
              </span>
              <span className="hand mt-0.5 block max-w-full truncate text-base leading-tight text-ink/75">
                {stop.value ?? "\u00a0"}
              </span>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
