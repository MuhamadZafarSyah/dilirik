"use client"

import { Fragment, useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react"
import { motion, useMotionValue, useScroll, useSpring, useTransform, type MotionValue } from "framer-motion"
import { cn } from "@/lib/utils"
import { MarkerInView } from "./pen"

/*
 * Gerak landing, polanya merujuk React Bits (SplitText, BlurText, ScrollFloat,
 * ScrollReveal, Counter, Magnet) dan ditulis ulang dengan CSS + framer-motion.
 * HTML dari server selalu tampil utuh. Elemen baru disembunyikan setelah
 * hidrasi, dan hanya kalau masih di bawah layar, jadi tanpa JavaScript atau
 * dengan reduced motion tidak ada teks yang hilang.
 */

/** Memanggil `hide` kalau elemen masih di bawah layar, lalu `show` sekali saat masuk layar. */
function revealOnce(element: HTMLElement, hide: () => void, show: () => void) {
  if (element.getBoundingClientRect().top < window.innerHeight) return
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
  hide()
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return
      show()
      observer.disconnect()
    },
    { rootMargin: "0px 0px -12% 0px" }
  )
  observer.observe(element)
  return () => {
    observer.disconnect()
    show()
  }
}

function useReveal<T extends HTMLElement>(enabled = true) {
  const ref = useRef<T>(null)
  useEffect(() => {
    const element = ref.current
    if (!element || !enabled) return
    return revealOnce(
      element,
      () => (element.dataset.shown = "false"),
      () => (element.dataset.shown = "true")
    )
  }, [enabled])
  return ref
}

const indexStyle = (index: number) => ({ "--i": index }) as CSSProperties

/**
 * Judul yang muncul per kata atau per huruf. `onLoad` untuk judul yang sudah
 * terlihat saat halaman dibuka: animasinya murni CSS, tidak menunggu hidrasi.
 */
export function SplitText({
  as: Tag = "h2",
  text,
  effect,
  by = "word",
  onLoad = false,
  id,
  className,
}: {
  as?: "h1" | "h2" | "h3"
  text: string
  effect: "rise" | "focus" | "flip" | "float" | "speak" | "stamp"
  by?: "word" | "char"
  onLoad?: boolean
  id?: string
  className?: string
}) {
  const ref = useReveal<HTMLHeadingElement>(!onLoad)
  const words = text.split(" ")
  let index = 0

  return (
    <Tag
      ref={ref}
      id={id}
      data-effect={effect}
      data-load={onLoad || undefined}
      // Huruf yang dipecah akan dieja satu-satu oleh pembaca layar tanpa label ini.
      aria-label={by === "char" ? text : undefined}
      className={className}
    >
      {words.map((word, w) => (
        <Fragment key={w}>
          <span aria-hidden={by === "char" || undefined} className="split-word">
            {by === "char" ? (
              [...word].map((char, c) => (
                <span key={c} className="split-unit" style={indexStyle(index++)}>
                  {char}
                </span>
              ))
            ) : (
              <span className="split-unit" style={indexStyle(index++)}>
                {word}
              </span>
            )}
          </span>
          {w < words.length - 1 && " "}
        </Fragment>
      ))}
    </Tag>
  )
}

/** Isi pendukung yang menyusul judulnya. `list` memunculkan tiap anak bergiliran. */
export function Reveal({
  children,
  list = false,
  delay = 0,
  className,
}: {
  children: ReactNode
  list?: boolean
  delay?: number
  className?: string
}) {
  const ref = useReveal<HTMLDivElement>()
  return (
    <div
      ref={ref}
      className={cn(list ? "reveal-list" : "reveal", className)}
      style={{ "--reveal-delay": `${delay}ms` } as CSSProperties}
    >
      {children}
    </div>
  )
}

const digits = Array.from({ length: 10 }, (_, digit) => digit)

/** Angka yang tiap digitnya bergulir seperti meteran. Pembaca layar mendapat angka biasa. */
export function RollingNumber({ value, className }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [zeroed, setZeroed] = useState(false)

  useEffect(() => {
    if (!ref.current) return
    return revealOnce(
      ref.current,
      () => setZeroed(true),
      () => setZeroed(false)
    )
  }, [])

  const places = String(value)
  return (
    <span ref={ref} className={cn("block", className)}>
      <span className="sr-only">{value}</span>
      <span aria-hidden className="rolling-number">
        {[...places].map((digit, i) => (
          // Kunci dihitung dari kanan supaya kolom satuan tetap sama saat digit bertambah.
          <span key={places.length - i} className="rolling-digit">
            <span
              style={{
                transform: `translateY(${zeroed ? 0 : Number(digit) * -10}%)`,
              }}
            >
              {digits.map((n) => (
                <span key={n}>{n}</span>
              ))}
            </span>
          </span>
        ))}
      </span>
    </span>
  )
}

/** Teks yang belum dibaca tetap cukup kontras untuk huruf besar (3:1) di latar kertas. */
const unreadOpacity = 0.55

function FillWord({
  progress,
  range,
  children,
}: {
  progress: MotionValue<number>
  range: [number, number]
  children: string
}) {
  const opacity = useTransform(progress, range, [unreadOpacity, 1])
  return (
    <motion.span style={{ opacity }} className="motion-reduce:opacity-100!">
      {children}
    </motion.span>
  )
}

/** Kalimat besar yang terisi kata demi kata seiring digulir. Bagian `mark` ikut distabilo. */
export function ScrollFill({
  parts,
  className,
}: {
  parts: ReadonlyArray<string | { mark: string }>
  className?: string
}) {
  const ref = useRef<HTMLParagraphElement>(null)
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 0.85", "end 0.6"],
  })
  const tokens = parts.map((part) => (typeof part === "string" ? part : part.mark).split(/(\s+)/).filter(Boolean))
  const total = tokens.flat().filter((token) => token.trim()).length
  let index = 0

  return (
    <p ref={ref} className={className}>
      {parts.map((part, p) => {
        const words = tokens[p]!.map((token, t) => {
          if (!token.trim()) return " "
          const start = index++ / total
          return (
            <FillWord key={t} progress={scrollYProgress} range={[start, Math.min(1, start + 2 / total)]}>
              {token}
            </FillWord>
          )
        })
        return typeof part === "string" ? (
          <Fragment key={p}>{words}</Fragment>
        ) : (
          <MarkerInView key={p}>{words}</MarkerInView>
        )
      })}
    </p>
  )
}

/** Tombol yang sedikit tertarik ke kursor. Sentuhan jari tidak memicunya. */
export function Magnet({ children, className }: { children: ReactNode; className?: string }) {
  const spring = { stiffness: 220, damping: 16, mass: 0.4 }
  const x = useSpring(useMotionValue(0), spring)
  const y = useSpring(useMotionValue(0), spring)

  const pull = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return
    const box = event.currentTarget.getBoundingClientRect()
    x.set((event.clientX - box.left - box.width / 2) * 0.25)
    y.set((event.clientY - box.top - box.height / 2) * 0.35)
  }
  const release = () => {
    x.set(0)
    y.set(0)
  }

  return (
    <div onPointerMove={pull} onPointerLeave={release} className={cn("w-fit", className)}>
      <motion.div style={{ x, y }} className="motion-reduce:transform-none!">
        {children}
      </motion.div>
    </div>
  )
}
