"use client"

import { useEffect, useRef } from "react"
import { motion, useInView, useReducedMotion, useScroll, useTransform } from "framer-motion"
import { Reveal, SplitText } from "./reveal"

const phone = "(max-width: 767px)"

/**
 * Rekaman papan lamaran. Papannya selebar 1916px dan tak terbaca di ponsel, jadi
 * ponsel mendapat potongan dua kolom yang mengikuti kartu saat dipindahkan.
 * Video berputar hanya selama terlihat; reduced motion cukup melihat gambarnya.
 */
export function TrackerDemo() {
  const frameRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const inView = useInView(videoRef, { amount: 0.3 })
  const reducedMotion = useReducedMotion()
  // Papan rebah lalu tegak selagi digulir, dan sudah rata saat videonya layak ditonton.
  const { scrollYProgress } = useScroll({
    target: frameRef,
    offset: ["start end", "start 0.35"],
  })
  const rotateX = useTransform(scrollYProgress, [0, 1], [24, 0])
  const scale = useTransform(scrollYProgress, [0, 1], [0.9, 1])

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    if (!inView || reducedMotion) {
      video.pause()
      return
    }
    // React tidak menulis atribut muted saat SSR, padahal autoplay mensyaratkannya.
    video.muted = true
    // Ditolak peramban (mode hemat daya): gambar di belakang video tetap tampil.
    video.play().catch(() => undefined)
  }, [inView, reducedMotion])

  return (
    <section aria-labelledby="judul-papan" className="py-20 lg:py-28">
      <div className="shell">
        <SplitText
          id="judul-papan"
          effect="float"
          by="char"
          text="Semua lamaranmu di satu papan"
          className="max-w-[18ch] text-4xl leading-[1.05] font-extrabold tracking-[-0.03em] text-balance sm:text-5xl lg:text-6xl"
        />
        <Reveal delay={300}>
          <p className="mt-5 max-w-[38rem] text-lg leading-relaxed text-ink/80">
            Geser kartunya tiap kali ada kabar, dari Disimpan sampai Offer. Skor dan versi CV yang kamu kirim tetap
            menempel di kartunya.
          </p>
        </Reveal>

        {/* Posisi scroll diukur di pembungkus diam, supaya kemiringannya tidak mengubah ukurannya sendiri. */}
        <div ref={frameRef} className="mt-10 lg:mt-14">
          <motion.div
            style={{ rotateX, scale, transformPerspective: 1400 }}
            className="relative -mx-5 aspect-[910/790] origin-top motion-reduce:transform-none! overflow-hidden border-y-2 border-line bg-paper sm:-mx-8 md:mx-0 md:aspect-[1916/904] md:rounded-2xl md:border-2 md:shadow-lift"
          >
            <picture>
              <source media={phone} srcSet="/demo-kanban-ponsel.webp" width={910} height={790} />
              <img
                src="/demo-kanban.webp"
                width={1916}
                height={904}
                loading="lazy"
                alt="Papan lamaran Dilirik dengan kolom Disimpan, Dilamar, Screening, dan Interview. Tiap kartu memuat posisi, perusahaan, versi CV, dan skor."
                className="absolute inset-0 h-full w-full object-cover"
              />
            </picture>
            <video
              ref={videoRef}
              muted
              loop
              playsInline
              disablePictureInPicture
              preload="none"
              width={1916}
              height={904}
              aria-label="Rekaman kartu lamaran dipindahkan dari kolom Dilamar ke Screening, Interview, lalu Offer"
              className="absolute inset-0 h-full w-full object-cover"
            >
              <source media={phone} src="/demo-kanban-ponsel.webm" type="video/webm" />
              <source media={phone} src="/demo-kanban-ponsel.mp4" type="video/mp4" />
              <source src="/demo-kanban.webm" type="video/webm" />
              <source src="/demo-kanban.mp4" type="video/mp4" />
            </video>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
