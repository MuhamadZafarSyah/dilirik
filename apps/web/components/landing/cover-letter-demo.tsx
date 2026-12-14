"use client"

import { useEffect, useRef, useState } from "react"
import { useInView, useReducedMotion } from "framer-motion"
import { FiCheck, FiCopy, FiRotateCcw, FiSkipForward } from "react-icons/fi"
import {
  COVER_LETTER_TEMPLATE_LABELS,
  COVER_LETTER_TEMPLATES,
  DEFAULT_COVER_LETTER_QUOTA,
  type CoverLetterTemplate,
} from "@dilirik/shared"
import { cn } from "@/lib/utils"
import { Reveal, SplitText } from "./reveal"
import { sampleJobTitle } from "./sample"

/**
 * Surat contoh untuk Nadia, ditulis tangan. Hanya memakai fakta yang ada di CV
 * contoh (CvSheet), sama seperti janji fitur aslinya.
 */
export const sampleLetters: Record<CoverLetterTemplate, string> = {
  professional: `Yth. Tim Rekrutmen,

Saya melamar posisi ${sampleJobTitle}. Saat ini saya Staf Media Sosial di Kedai Lentera, mengelola akun Instagram dan TikTok dengan lima posting per minggu serta menulis caption dan naskah video pendek.

Saya juga menganalisis performa konten lewat Meta Business Suite dan melaporkannya tiap bulan.

Saya berharap bisa membahas pengalaman ini dalam wawancara.

Hormat saya,
Nadia Prameswari`,
  modern: `Halo Tim Rekrutmen,

Tiga hal dari pengalaman saya yang cocok untuk posisi ${sampleJobTitle}:

• Mengelola Instagram dan TikTok Kedai Lentera, lima posting per minggu
• Menulis caption dan naskah video pendek
• Membaca performa konten lewat Meta Business Suite untuk laporan bulanan

Saya senang kalau bisa mengobrol lebih lanjut.

Salam,
Nadia Prameswari`,
  creative: `Halo,

Lima kali seminggu ada posting baru di Instagram dan TikTok Kedai Lentera. Saya yang menulis caption-nya, menyusun naskah videonya, lalu membuka Meta Business Suite untuk melihat apa yang terjadi setelahnya.

Kebiasaan itu yang ingin saya bawa ke posisi ${sampleJobTitle}. Boleh kita ngobrol?

Salam hangat,
Nadia Prameswari`,
}

/** Teks dipecah per kata beserta spasinya, supaya baris baru tetap utuh saat diketik. */
export const letterTokens = (text: string) => text.match(/\S+\s*/g) ?? []

const controlClass =
  "scrawl inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl border-2 px-4 text-lg font-bold transition-[background-color,opacity,transform] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50"

function CoverLetterRoom() {
  const roomRef = useRef<HTMLDivElement>(null)
  const inView = useInView(roomRef, { amount: 0.35 })
  const reducedMotion = useReducedMotion()
  // Diisi setelah hidrasi; server tidak tahu preferensi gerak, jadi render pertama harus sama.
  const [still, setStill] = useState(false)
  const [template, setTemplate] = useState<CoverLetterTemplate>("professional")
  const [words, setWords] = useState(0)
  const [copy, setCopy] = useState<"idle" | "copied" | "failed">("idle")

  const letter = sampleLetters[template]
  const tokens = letterTokens(letter)
  const shown = still ? tokens.length : words
  const done = shown >= tokens.length

  useEffect(() => setStill(Boolean(reducedMotion)), [reducedMotion])

  useEffect(() => {
    if (!inView || done) return
    // Jeda pertama meniru AI yang sedang menyusun.
    const timer = setTimeout(() => setWords(words + 1), words === 0 ? 1200 : 60)
    return () => clearTimeout(timer)
  }, [words, inView, done])

  const write = (next: CoverLetterTemplate) => {
    setTemplate(next)
    setWords(0)
    setCopy("idle")
  }

  const copyLetter = async () => {
    try {
      await navigator.clipboard.writeText(letter)
      setCopy("copied")
    } catch {
      setCopy("failed")
    }
  }

  return (
    <div
      ref={roomRef}
      role="group"
      aria-label="Demo pembuat surat lamaran"
      className="rounded-2xl border-2 border-line bg-paper p-4 shadow-lift sm:p-6"
    >
      <div className="flex items-start justify-between gap-4 border-b border-ink/15 pb-4">
        <div>
          <p className="hand text-xl leading-tight font-bold sm:text-3xl">{sampleJobTitle}</p>
          <p className="scrawl text-lg leading-snug text-ink/75">CV: Nadia Prameswari</p>
        </div>
        <p
          className={cn(
            "scrawl min-w-28 shrink-0 rounded-xl border text-center px-3 py-1.5 text-base leading-tight font-bold transition-colors",
            done ? "border-green/60 bg-green/20" : "border-yellow/80 bg-yellow/40"
          )}
        >
          {done ? "Surat siap" : words === 0 ? "Menyusun" : "Menulis"}
        </p>
      </div>

      <fieldset className="mt-4">
        <legend className="scrawl text-lg leading-tight font-bold text-ink/75">Pilih gaya surat</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {COVER_LETTER_TEMPLATES.map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={key === template}
              onClick={() => write(key)}
              className={cn(
                controlClass,
                key === template ? "border-ink bg-yellow" : "border-ink/25 bg-panel hover:border-ink"
              )}
            >
              {key === template && <FiCheck aria-hidden className="h-4 w-4" />}
              {COVER_LETTER_TEMPLATE_LABELS[key].id}
            </button>
          ))}
        </div>
      </fieldset>

      {/* Ketiga surat ditumpuk tak terlihat di sel yang sama supaya tinggi panel tidak berubah. */}
      <div className="mt-4 grid rounded-sm border border-line bg-panel p-4 text-[0.9375rem] leading-relaxed whitespace-pre-line shadow-paper sm:p-6">
        {COVER_LETTER_TEMPLATES.map((key) => (
          <p key={key} aria-hidden className="invisible col-start-1 row-start-1">
            {sampleLetters[key]}
          </p>
        ))}
        <p aria-hidden className="col-start-1 row-start-1">
          {tokens.slice(0, shown).join("")}
          {!done && <span className="ml-0.5 inline-block h-4 w-2 translate-y-0.5 bg-pen" />}
        </p>
        <p className="sr-only">{letter}</p>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
        {!still && (
          <button
            type="button"
            onClick={() => (done ? write(template) : setWords(tokens.length))}
            className={cn(controlClass, "border-ink bg-yellow enabled:hover:bg-yellow/80")}
          >
            {done ? <FiRotateCcw aria-hidden className="h-4 w-4" /> : <FiSkipForward aria-hidden className="h-4 w-4" />}
            {done ? "Tulis ulang" : "Tampilkan semua"}
          </button>
        )}
        <button
          type="button"
          onClick={copyLetter}
          className={cn(controlClass, "border-ink/25 bg-panel hover:border-ink")}
        >
          <FiCopy aria-hidden className="h-4 w-4" />
          Salin teks
        </button>
      </div>
      <p role="status" className="mt-2 min-h-5 text-center text-sm text-ink/75">
        {copy === "copied" && "Surat contoh tersalin."}
        {copy === "failed" && "Gagal menyalin. Blok teksnya lalu salin manual."}
      </p>
    </div>
  )
}

export function CoverLetterDemo() {
  return (
    <section
      id="surat-lamaran"
      aria-labelledby="judul-surat"
      className="scroll-mt-16 border-y border-line bg-panel py-20 lg:py-16"
    >
      <div className="shell grid gap-10 lg:grid-cols-[minmax(0,8fr)_minmax(0,5fr)] lg:items-center lg:gap-14">
        <div className="lg:order-2">
          <SplitText
            id="judul-surat"
            effect="flip"
            by="char"
            text="Surat lamaran dari CV kamu sendiri"
            className="max-w-[16ch] text-4xl leading-[1.05] font-extrabold tracking-[-0.03em] text-balance sm:text-5xl"
          />
          <Reveal delay={500}>
            <p className="mt-5 max-w-[34rem] text-lg leading-relaxed text-ink/80">
              Pilih CV dan lowongannya, lalu AI menyusun suratnya dari isi keduanya. Gayanya bisa profesional, modern,
              atau kreatif, dalam bahasa Indonesia atau Inggris.
            </p>
            <p className="mt-4 max-w-[34rem] text-lg leading-relaxed text-ink/80">
              Hasilnya bisa kamu edit, salin, atau unduh sebagai PDF, DOCX, dan TXT. Kuotanya{" "}
              {DEFAULT_COVER_LETTER_QUOTA} surat per bulan.
            </p>
          </Reveal>
        </div>

        <figure className="min-w-0 lg:order-1">
          <Reveal>
            <CoverLetterRoom />
          </Reveal>
          <figcaption className="mt-3 text-sm text-ink/75">
            Demo dengan surat contoh, bukan hasil AI langsung
          </figcaption>
        </figure>
      </div>
    </section>
  )
}
