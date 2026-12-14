"use client"

import { useState } from "react"
import { cn } from "@/lib/utils"
import { Reveal, RollingNumber, SplitText } from "./reveal"
import { REQUIREMENT_WEIGHT, sampleRequirements, sampleScore } from "./sample"

/** Kalkulator dengan rumus asli, supaya skor bisa diperiksa dan bukan sekadar dipercaya. */
export function ScoreCalculator() {
  const [found, setFound] = useState<ReadonlySet<string>>(
    () => new Set(sampleRequirements.filter((r) => r.status === "match").map((r) => r.id))
  )
  const { gained, total, score } = sampleScore(found)

  const toggle = (id: string) =>
    setFound((current) => {
      const next = new Set(current)
      if (!next.delete(id)) next.add(id)
      return next
    })

  return (
    <section id="skor" className="scroll-mt-16 border-y border-line bg-panel py-20 lg:py-28">
      <div className="shell">
        <SplitText
          effect="flip"
          by="char"
          text="Skornya bisa kamu hitung sendiri"
          className="text-4xl leading-[1.05] font-extrabold tracking-[-0.03em] text-balance sm:text-5xl"
        />
        <Reveal delay={300}>
          <p className="mt-4 max-w-[38rem] text-lg leading-relaxed text-ink/80">
            Centang syarat yang ada di CV contoh. Angkanya berubah dengan bobot yang sama seperti di aplikasi.
          </p>
        </Reveal>

        <div className="mt-10 grid items-end gap-10 lg:mt-14 lg:grid-cols-[auto_minmax(0,1fr)] lg:gap-20">
          <output aria-live="polite" className="block lg:w-[25rem]">
            <RollingNumber
              value={score}
              className="text-[clamp(8rem,24vw,15rem)] leading-[0.8] font-extrabold tracking-[-0.06em] tabular-nums"
            />
            <span className="mt-6 block text-base text-ink/80">
              {gained} dari {total} poin, dibulatkan ke skala 100
            </span>
          </output>

          <fieldset>
            <legend className="sr-only">Syarat yang ada di CV</legend>
            <Reveal list>
              {sampleRequirements.map((item) => {
                const checked = found.has(item.id)
                return (
                  <label
                    key={item.id}
                    className="group flex min-h-16 cursor-pointer items-center gap-4 border-b border-line py-3 text-lg font-semibold last:border-0 hover:bg-ink/[0.03] active:bg-ink/[0.06] sm:text-xl"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggle(item.id)}
                      className="h-6 w-6 shrink-0 accent-ink"
                    />
                    <span className="flex-1">
                      <span className="marker" data-on={checked}>
                        {item.label}
                      </span>
                    </span>
                    <span className={cn("text-sm font-medium text-ink/75", !checked && "line-through")}>
                      {item.kind === "must" ? "wajib" : "nilai tambah"}, {REQUIREMENT_WEIGHT[item.kind]} poin
                    </span>
                  </label>
                )
              })}
            </Reveal>
          </fieldset>
        </div>

        <Reveal className="mt-10">
          <p className="max-w-[42rem] text-base leading-relaxed text-ink/80">
            Hitungan ini menyumbang 40% dari skor akhir. Sisanya 60% dari AI yang membandingkan makna pengalamanmu
            dengan kebutuhan lowongan. Kalau AI-nya sedang gagal, skor memakai hitungan ini saja.
          </p>
        </Reveal>
      </div>
    </section>
  )
}
