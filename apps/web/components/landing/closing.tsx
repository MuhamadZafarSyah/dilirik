"use client"

import { useRef } from "react"
import { motion, useMotionTemplate, useScroll, useTransform } from "framer-motion"
import { PrimaryCta } from "./cta"
import { CvSheet } from "./cv-sheet"
import { PenScore } from "./pen"
import { Magnet, Reveal, SplitText } from "./reveal"
import { scoreAfter } from "./sample"

/** Satu-satunya blok merah di halaman. CV yang dibuka di hero kembali dalam versi revisinya. */
export function Closing() {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] })
  const sheet = useTransform(scrollYProgress, [0, 1], [160, 0])
  const score = useTransform(scrollYProgress, [0, 1], [300, 0])
  const sheetY = useMotionTemplate`calc(${sheet}px * var(--depth))`
  const scoreY = useMotionTemplate`calc(${score}px * var(--depth))`

  return (
    <section ref={ref} className="relative overflow-clip bg-pen text-panel">
      <div className="shell grid gap-12 pt-20 lg:min-h-[34rem] lg:grid-cols-[1.1fr_1fr] lg:pt-0">
        <div className="lg:self-center lg:py-24">
          <SplitText
            effect="stamp"
            text="Bawa satu lowongan yang kamu incar"
            className="max-w-[14ch] text-4xl leading-[1.04] font-extrabold tracking-[-0.03em] text-balance sm:text-5xl lg:text-6xl"
          />
          <Reveal delay={450}>
            <p className="mt-5 max-w-[30rem] text-lg leading-relaxed">
              Buat akun, tempel lowongannya, dan lihat skor CV kamu sebelum kamu kirim.
            </p>
            <Magnet className="mt-8">
              <PrimaryCta tone="paper" />
            </Magnet>
          </Reveal>
        </div>

        <div aria-hidden className="relative pb-14 [--depth:0.3] lg:p-0 lg:[--depth:1]">
          <motion.div
            style={{ y: sheetY }}
            className="w-[96%] max-w-[28rem] motion-reduce:transform-none! lg:absolute lg:top-12 lg:left-0 lg:w-[90%]"
          >
            <CvSheet evidence rewritten className="rotate-2" />
          </motion.div>
          <motion.div
            style={{ y: scoreY }}
            className="relative -mt-5 ml-auto w-fit motion-reduce:transform-none! sm:ml-[23rem] lg:absolute lg:right-0 lg:bottom-14 lg:m-0"
          >
            <div className="-rotate-3 rounded-sm bg-panel p-2 shadow-lift">
              <PenScore score={scoreAfter} />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
