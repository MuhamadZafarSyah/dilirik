"use client"

import { useState, useSyncExternalStore } from "react"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"
import { CvSheet } from "./cv-sheet"
import { PenScore } from "./pen"
import { RequirementSlip } from "./requirement-slip"
import { Reveal, SplitText } from "./reveal"
import { sampleRejected, scoreAfter, scoreBefore } from "./sample"

const steps = [
  {
    title: "Lowongan dipecah jadi daftar syarat",
    body: "Teks lowongan yang panjang dirapikan jadi syarat satu per satu, lalu dipisah antara yang wajib dan yang cuma nilai tambah.",
  },
  {
    title: "Tiap syarat dicari buktinya di CV",
    body: "“Mengelola media sosial” ketemu di baris Instagram dan TikTok. Istilahnya tidak harus sama persis, karena Dilirik juga mengenali padanan dan keahlian yang saling berkaitan.",
  },
  {
    title: "Yang kurang dibagi dua",
    body: "Nadia tiap bulan membaca data konten, tapi yang tertulis hanya “laporan”. Itu tinggal diperjelas. SEO lain cerita: tidak ada jejaknya, jadi laporan bilang terus terang bahwa itu perlu dipelajari.",
  },
  {
    title: "Kalimat lemah ditulis ulang",
    body: `Versi barunya hanya memakai fakta yang sudah tertulis di CV. Satu kalimat ini menaikkan skor contoh dari ${scoreBefore} ke ${scoreAfter}.`,
  },
  {
    title: "Saran yang mengarang dibuang",
    body: "Angka 40% tidak pernah ada di CV Nadia. Setiap saran diperiksa ulang oleh kode, dan yang tidak punya pijakan tidak sampai ke kamu.",
  },
]

const desktopQuery = "(min-width: 1024px)"

function useIsDesktop() {
  return useSyncExternalStore(
    (notify) => {
      const query = window.matchMedia(desktopQuery)
      query.addEventListener("change", notify)
      return () => query.removeEventListener("change", notify)
    },
    () => window.matchMedia(desktopQuery).matches,
    () => true
  )
}

function TimelineSegment({ filled, className }: { filled: boolean; className: string }) {
  return (
    <span aria-hidden className={cn("absolute left-[7px] h-dvh w-0.5 bg-line", className)}>
      <span
        className={cn(
          "block h-full origin-top bg-pen transition-transform duration-500 ease-out [transition-delay:inherit] motion-reduce:transition-none",
          filled ? "scale-y-100" : "scale-y-0"
        )}
      />
    </span>
  )
}

/**
 * Scrollytelling: satu CV contoh diproses lima tahap. Panggungnya sticky,
 * teksnya mengalir normal, jadi tanpa animasi pun ceritanya tetap terbaca.
 * Pola panggung sticky merujuk "Scroll 01" di 21st.dev.
 */
export function CvStory() {
  const [active, setActive] = useState(0)
  const desktop = useIsDesktop()
  // Di ponsel panggung menutup separuh atas layar, jadi garis pemicunya lebih rendah.
  const margin = desktop ? "-58% 0px -38% 0px" : "-84% 0px -12% 0px"

  return (
    <section id="cara-kerja" className="scroll-mt-16 pt-20 lg:pt-28">
      <div className="shell">
        <SplitText
          effect="focus"
          text="Satu CV, dibaca sampai ketemu masalahnya"
          className="max-w-[18ch] text-4xl leading-[1.05] font-extrabold tracking-[-0.03em] text-balance sm:text-5xl lg:text-6xl"
        />
        <Reveal delay={350}>
          <p className="mt-5 max-w-[38rem] text-lg leading-relaxed text-ink/80">
            Nadia dan lowongannya fiktif. Prosesnya sama dengan yang dijalani CV kamu.
          </p>
        </Reveal>
      </div>

      <div className="shell mt-8 lg:mt-0 lg:grid lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-14">
        <div
          aria-hidden
          className="sticky top-16 z-10 -mx-5 h-[60dvh] overflow-clip border-b border-line bg-paper px-5 sm:-mx-8 sm:px-8 lg:order-2 lg:mx-0 lg:flex lg:h-[calc(100dvh-4rem)] lg:items-center lg:overflow-visible lg:border-0 lg:px-0"
        >
          <div className="relative mx-auto h-full w-full max-w-[27rem] pt-4 lg:h-[36rem] lg:max-w-none lg:pt-0">
            <div
              className={cn(
                "transition-[transform,opacity] duration-700 ease-out lg:absolute lg:top-6 lg:left-0 lg:w-[61%]",
                active === 0 ? "translate-y-6 opacity-25" : "opacity-100",
                active === 4 && "max-lg:-translate-y-3"
              )}
            >
              {/* Di ponsel lembarnya diskalakan menurut tinggi layar supaya muat utuh di panggung. */}
              <CvSheet
                evidence={active >= 1}
                gaps={active >= 2}
                rewritten={active >= 3}
                className="-rotate-1 max-lg:origin-top max-lg:scale-[0.94] max-lg:[@media(min-height:601px)_and_(max-height:760px)]:scale-[0.86] max-lg:[@media(max-height:600px)]:scale-[0.68]"
              />
            </div>

            <div
              className={cn(
                "absolute top-6 left-1/2 w-[17rem] -translate-x-1/2 transition-[transform,opacity] duration-700 ease-out lg:top-0 lg:right-0 lg:left-auto lg:w-[38%] lg:translate-x-0",
                active === 0
                  ? "lg:-translate-x-[52%] lg:translate-y-14 lg:scale-110"
                  : "opacity-0 max-lg:-translate-y-8 lg:opacity-100"
              )}
            >
              <RequirementSlip
                checked={active >= 3 ? "revised" : active === 2 ? "all" : active === 1 ? "match" : "none"}
                className="rotate-2"
              />
            </div>

            <div
              className={cn(
                "absolute right-0 bottom-3 transition-[transform,opacity] duration-500 lg:right-4 lg:bottom-0",
                active >= 2 ? "opacity-100" : "translate-y-4 opacity-0"
              )}
            >
              <div className="rounded-sm bg-panel p-1 shadow-lift max-lg:origin-bottom-right max-lg:scale-75">
                <PenScore key={`${active >= 2}-${active >= 3}`} score={active >= 3 ? scoreAfter : scoreBefore} />
              </div>
            </div>

            <div
              className={cn(
                "absolute bottom-4 left-0 w-[64%] transition-[transform,opacity] duration-500 ease-out lg:bottom-2 lg:left-[6%] lg:w-[52%]",
                active === 4 ? "opacity-100" : "translate-y-10 opacity-0"
              )}
            >
              <div className="-rotate-2 rounded-sm border border-line bg-panel p-4 text-sm shadow-lift">
                <p className="text-ink/75 line-through decoration-pen decoration-2">{sampleRejected}</p>
                <p className="scrawl mt-1 text-xl leading-tight font-bold text-pen">angkanya dari mana?</p>
              </div>
            </div>
          </div>
        </div>

        <ol className="relative lg:order-1">
          {steps.map((step, index) => (
            <li
              key={step.title}
              className="flex min-h-[62dvh] items-start overflow-y-clip pt-10 last:min-h-[48dvh] lg:min-h-[85dvh] lg:items-center lg:pt-0 lg:last:min-h-[calc(100dvh-4rem)]"
            >
              <motion.div viewport={{ margin }} onViewportEnter={() => setActive(index)} className="relative pl-9">
                {/* Garis waktu: tiap langkah menggambar separuh atas dan bawahnya, dipotong di batas <li>. */}
                {index > 0 && (
                  <TimelineSegment filled={active >= index} className="bottom-[calc(100%-1rem)] delay-300" />
                )}
                {index < steps.length - 1 && <TimelineSegment filled={active > index} className="top-4" />}
                <span
                  aria-hidden
                  className={cn(
                    "absolute top-2 left-0 size-4 rounded-full border-2 transition-[background-color,border-color,transform] duration-300 motion-reduce:transition-none sm:top-2.5",
                    active >= index ? "border-pen bg-pen" : "border-line bg-paper",
                    active === index && "scale-125 delay-500"
                  )}
                />
                <div className={cn("transition-opacity duration-500", active !== index && "lg:opacity-60")}>
                  <SplitText
                    as="h3"
                    effect="rise"
                    text={step.title}
                    className="text-2xl leading-tight font-extrabold tracking-tight sm:text-3xl"
                  />
                  <Reveal delay={200}>
                    <p className="mt-3 max-w-[30rem] text-base leading-relaxed text-ink/80 sm:text-lg">{step.body}</p>
                  </Reveal>
                </div>
              </motion.div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
