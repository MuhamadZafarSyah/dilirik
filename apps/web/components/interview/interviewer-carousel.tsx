"use client"

import { useRef, type KeyboardEvent } from "react"
import Image from "next/image"
import { FiChevronLeft, FiChevronRight, FiStar } from "react-icons/fi"
import { INTERVIEW_PERSONAS, type InterviewPersona } from "@dilirik/shared"
import { cn } from "@/lib/utils"

type Lang = "id" | "en"

export type Interviewer = {
  persona: InterviewPersona
  name: string
  role: Record<Lang, string>
  style: Record<Lang, string>
  /** Contoh kalimat pembuka, supaya pengguna tahu nada bicaranya sebelum mulai. */
  opener: Record<Lang, string>
  stars: number
}

/**
 * Empat pewawancara, satu per mode. Ilustrasinya Open Peeps (CC0) dari
 * DiceBear, lihat public/interviewers/README.md. Nama dan perusahaannya fiktif.
 */
export const INTERVIEWERS: Record<InterviewPersona, Interviewer> = {
  SANTAI: {
    persona: "SANTAI",
    name: "Kak Laras",
    role: { id: "HR di startup", en: "Startup HR" },
    style: { id: "Ngobrol hangat, cocok buat pemanasan", en: "Warm chat, good for warming up" },
    opener: {
      id: "Santai aja ya. Cerita dong, belakangan ini kamu lagi sibuk ngerjain apa?",
      en: "No pressure. So tell me, what have you been working on lately?",
    },
    stars: 1,
  },
  NETRAL: {
    persona: "NETRAL",
    name: "Pak Dimas",
    role: { id: "HR generalist", en: "HR generalist" },
    style: { id: "Pertanyaan HR pada umumnya", en: "Typical HR questions" },
    opener: {
      id: "Selamat pagi. Silakan perkenalkan diri Anda secara singkat.",
      en: "Good morning. Please give me a short introduction about yourself.",
    },
    stars: 2,
  },
  TEGAS: {
    persona: "TEGAS",
    name: "Bu Sekar",
    role: { id: "Tech lead", en: "Tech lead" },
    style: { id: "To the point, menggali detail jawaban", en: "To the point, digs into details" },
    opener: {
      id: "Langsung saja. Masalah tersulit apa yang pernah Anda selesaikan, dan apa peran Anda di situ?",
      en: "Let's get to it. What's the hardest problem you've solved, and what was your part in it?",
    },
    stars: 3,
  },
  MENEKAN: {
    persona: "MENEKAN",
    name: "Pak Hendra",
    role: { id: "Direktur", en: "Director" },
    style: { id: "Menantang dan menguji argumen", en: "Challenges and stress-tests you" },
    opener: {
      id: "CV Anda biasa saja. Kenapa saya harus memilih Anda dibanding ratusan pelamar lain?",
      en: "Your CV looks ordinary. Why should I pick you over hundreds of other applicants?",
    },
    stars: 4,
  },
}

function Stars({ count, lang }: { count: number; lang: Lang }) {
  return (
    <span
      className="inline-flex items-center gap-0.5"
      aria-label={lang === "id" ? `Kesulitan ${count} dari 4` : `Difficulty ${count} of 4`}
    >
      {Array.from({ length: 4 }, (_, i) => (
        <FiStar
          key={i}
          aria-hidden
          className={cn("size-3.5", i < count ? "fill-yellow text-ink" : "text-ink/25")}
        />
      ))}
    </span>
  )
}

/**
 * Carousel gelombang 3D (pola "Wave" ThreeUI, ditulis ulang dengan CSS):
 * pewawancara terpilih berdiri di tengah, sisanya berbaris miring ke belakang.
 * Memilih = memutar ke tengah. Panah kiri/kanan, klik kartu samping, atau
 * tombol panah semuanya memutar carousel; tanpa animasi, urutannya tetap sama.
 */
export function InterviewerCarousel({
  value,
  onChange,
  lang,
}: {
  value: InterviewPersona
  onChange: (persona: InterviewPersona) => void
  lang: Lang
}) {
  const groupRef = useRef<HTMLDivElement>(null)
  const active = INTERVIEW_PERSONAS.indexOf(value)

  const go = (index: number) => {
    const next = INTERVIEW_PERSONAS[Math.max(0, Math.min(INTERVIEW_PERSONAS.length - 1, index))]
    if (next && next !== value) onChange(next)
  }

  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
    if (step === undefined) return
    event.preventDefault()
    go(active + step)
    // Fokus ikut pindah ke kartu yang baru, sesuai pola radiogroup.
    requestAnimationFrame(() => groupRef.current?.querySelector<HTMLElement>("[aria-checked='true']")?.focus())
  }

  const current = INTERVIEWERS[value]

  return (
    <div className="space-y-5">
      {/* Kartu samping boleh keluar sedikit, tapi tidak sampai membuat halaman bisa digeser ke samping. */}
      <div className="relative overflow-x-clip pb-1">
        <div
          ref={groupRef}
          role="radiogroup"
          aria-label={lang === "id" ? "Pilih pewawancara" : "Choose an interviewer"}
          onKeyDown={onKeyDown}
          className="relative mx-auto h-[15.5rem] [perspective:1100px] sm:h-[18rem]"
        >
          {INTERVIEW_PERSONAS.map((persona, index) => {
            const person = INTERVIEWERS[persona]
            const offset = index - active
            const distance = Math.abs(offset)
            const selected = offset === 0
            return (
              <button
                key={persona}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={`${person.name}, ${person.role[lang]}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => go(index)}
                style={
                  {
                    "--x": `${offset * 92}%`,
                    "--ry": `${offset * -24}deg`,
                    "--z": `${distance * -130}px`,
                    "--s": `${1 - distance * 0.12}`,
                    zIndex: 10 - distance,
                    opacity: distance > 2 ? 0 : 1 - distance * 0.45,
                  } as React.CSSProperties
                }
                className={cn(
                  "absolute top-0 left-1/2 flex h-full w-[12.5rem] cursor-pointer flex-col rounded-2xl text-center [transform-style:preserve-3d] sm:w-[14.5rem]",
                  "[transform:translateX(calc(-50%+var(--x)))_translateZ(var(--z))_rotateY(var(--ry))_scale(var(--s))]",
                  "transition-[transform,opacity,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                  "focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ink",
                  distance > 2 && "pointer-events-none"
                )}
              >
                <span className="relative block flex-1">
                  <Image
                    src={`/interviewers/${persona.toLowerCase()}.svg`}
                    alt=""
                    fill
                    sizes="240px"
                    className="object-contain object-bottom"
                    priority={selected}
                    unoptimized
                  />
                </span>
                <span className="block px-2 pt-3 pb-1">
                  <span className="hand block text-2xl leading-none font-bold text-ink">{person.name}</span>
                  <span className="mt-1 flex items-center justify-center gap-2 text-xs font-semibold text-muted">
                    {person.role[lang]}
                    <Stars count={person.stars} lang={lang} />
                  </span>
                </span>
              </button>
            )
          })}
        </div>

        <button
          type="button"
          onClick={() => go(active - 1)}
          disabled={active === 0}
          aria-label={lang === "id" ? "Pewawancara sebelumnya" : "Previous interviewer"}
          className="absolute top-1/2 left-0 z-20 grid size-11 -translate-y-1/2 place-items-center rounded-full border-2 border-ink bg-panel text-ink shadow-paper transition-opacity hover:bg-yellow disabled:pointer-events-none disabled:opacity-0"
        >
          <FiChevronLeft className="size-5" aria-hidden />
        </button>
        <button
          type="button"
          onClick={() => go(active + 1)}
          disabled={active === INTERVIEW_PERSONAS.length - 1}
          aria-label={lang === "id" ? "Pewawancara berikutnya" : "Next interviewer"}
          className="absolute top-1/2 right-0 z-20 grid size-11 -translate-y-1/2 place-items-center rounded-full border-2 border-ink bg-panel text-ink shadow-paper transition-opacity hover:bg-yellow disabled:pointer-events-none disabled:opacity-0"
        >
          <FiChevronRight className="size-5" aria-hidden />
        </button>
      </div>

      {/* Balon kata: contoh kalimat pembuka pewawancara yang sedang di tengah. */}
      <div aria-live="polite" className="relative mx-auto max-w-md">
        <span
          aria-hidden
          className="absolute -top-2 left-1/2 size-4 -translate-x-1/2 rotate-45 border-t-2 border-l-2 border-ink bg-panel"
        />
        <div className="rounded-2xl border-2 border-ink bg-panel px-5 py-4 text-center shadow-paper">
          <p key={value} className="text-base leading-relaxed text-ink motion-safe:animate-[fade-in_0.35s_ease-out]">
            “{current.opener[lang]}”
          </p>
          <p className="mt-2 text-xs font-semibold text-muted">
            {current.style[lang]}
          </p>
        </div>
      </div>
    </div>
  )
}
