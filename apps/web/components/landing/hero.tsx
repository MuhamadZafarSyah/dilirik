"use client"

import { useRef } from "react"
import { motion, useMotionTemplate, useScroll, useTransform } from "framer-motion"
import { PrimaryCta } from "./cta"
import { CvSheet } from "./cv-sheet"
import { PenScore } from "./pen"
import { RequirementSlip } from "./requirement-slip"
import { Magnet, SplitText } from "./reveal"
import { scoreBefore } from "./sample"

/**
 * Tiga lapis kertas bergerak dengan kecepatan berbeda: lowongan paling
 * belakang, CV di tengah, nilai paling depan. Kedalaman itu memberi tahu urutan
 * bacanya, CV dulu baru nilainya. Di ponsel lembar CV ikut alur normal supaya
 * tinggi bagian mengikuti isinya dan kertasnya tidak pernah terpotong.
 */
export function Hero() {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] })
  const slip = useTransform(scrollYProgress, [0, 1], [0, 170])
  const sheet = useTransform(scrollYProgress, [0, 1], [0, -50])
  const score = useTransform(scrollYProgress, [0, 1], [0, -240])
  // --depth mengecilkan jarak parallax di layar sempit, tempat kertasnya lebih rapat.
  const slipY = useMotionTemplate`calc(${slip}px * var(--depth))`
  const sheetY = useMotionTemplate`calc(${sheet}px * var(--depth))`
  const scoreY = useMotionTemplate`calc(${score}px * var(--depth))`

  return (
    <section ref={ref} className="relative overflow-clip border-b border-line">
      <div className="shell grid gap-x-12 pt-12 lg:min-h-[calc(100dvh-4rem)] lg:grid-cols-[1.2fr_1fr] lg:pt-0">
        <div className="lg:self-center lg:pb-16">
          <SplitText
            as="h1"
            onLoad
            effect="rise"
            text="Cari tahu kenapa CV kamu belum dilirik"
            className="text-[clamp(2.5rem,4.1vw,3.6rem)] leading-[1.02] font-extrabold tracking-[-0.035em] text-balance"
          />
          <p className="load-fade [--load-delay:0.35s] mt-6 max-w-[34rem] text-lg leading-relaxed text-ink/80 sm:text-xl">
            Tempel lowongannya, unggah CV kamu. Dilirik menunjukkan syarat yang cocok, yang kurang, dan kalimat mana
            yang perlu ditulis ulang.
          </p>
          <div className="load-fade mt-8 flex flex-wrap items-center gap-3 [--load-delay:0.45s]">
            <Magnet>
              <PrimaryCta />
            </Magnet>
            <a
              href="#cara-kerja"
              className="inline-flex h-13 items-center rounded-xl border-2 border-ink/25 px-6 font-bold transition-colors hover:border-ink active:bg-ink/5"
            >
              Lihat cara kerjanya
            </a>
          </div>
        </div>

        <figure className="relative mt-12 [--depth:0.2] lg:mt-0 lg:[--depth:1]">
          <div aria-hidden className="relative pt-12 pb-12 lg:absolute lg:inset-0 lg:p-0">
            <motion.div
              style={{ y: slipY }}
              className="absolute top-0 right-2 w-[64%] motion-reduce:transform-none! sm:w-[18rem] lg:top-[7%] lg:-right-4 lg:w-[64%] xl:-right-10"
            >
              <RequirementSlip className="load-drop rotate-6 [--load-delay:0.25s]" />
            </motion.div>
            <motion.div
              style={{ y: sheetY }}
              className="relative w-[94%] max-w-[29rem] motion-reduce:transform-none! lg:absolute lg:top-[19%] lg:left-0 lg:w-[88%]"
            >
              <CvSheet evidence gaps className="load-drop load-marks -rotate-2 [--load-delay:0.45s]" />
            </motion.div>
            <motion.div
              style={{ y: scoreY }}
              className="relative -mt-5 ml-auto w-fit motion-reduce:transform-none! sm:ml-[24rem] lg:absolute lg:top-[71%] lg:-right-2 lg:m-0 xl:-right-6"
            >
              <div className="load-drop rotate-3 rounded-sm bg-panel p-2 shadow-lift [--load-delay:1.2s] [--pen-delay:1.7s]">
                <PenScore score={scoreBefore} />
              </div>
            </motion.div>
          </div>
          <figcaption className="sr-only">
            Contoh ilustrasi: CV seorang staf media sosial dicocokkan dengan lowongan Content Marketing Specialist dan
            mendapat skor {scoreBefore} dari 100.
          </figcaption>
        </figure>
      </div>
    </section>
  )
}
