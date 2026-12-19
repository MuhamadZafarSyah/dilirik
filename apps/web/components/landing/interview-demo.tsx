"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import { motion, useInView, useReducedMotion } from "framer-motion"
import {
  FiCheck,
  FiMessageSquare,
  FiMic,
  FiMicOff,
  FiPhoneOff,
  FiRotateCcw,
  FiStar,
  FiTarget,
  FiThumbsUp,
  FiTrendingUp,
  FiZap,
} from "react-icons/fi"
import { INTERVIEW_MAX_DURATION_SEC, INTERVIEW_PERSONAS, type InterviewPersona } from "@dilirik/shared"
import { INTERVIEWERS, type Interviewer } from "@/components/interview/interviewer-carousel"
import { cn } from "@/lib/utils"
import { Sticky } from "@/components/ui/card"
import { ScoreGauge } from "@/components/ui/gauge"
import { Reveal, SplitText } from "./reveal"
import { sampleJobTitle } from "./sample"

/** Percakapan contoh dengan Nadia, kandidat fiktif di seluruh landing. */
export const interviewTurns = [
  {
    role: "ai",
    text: "Selamat pagi, Nadia. Angka apa yang pertama kamu lihat di laporan bulanan?",
  },
  {
    role: "kamu",
    text: "Jumlah simpan, karena itu tanda kontennya berguna buat pelanggan kedai.",
  },
  { role: "ai", text: "Pernah ada keputusan yang berubah karena angka itu?" },
  {
    role: "kamu",
    text: "Pernah. Konten resep paling banyak disimpan, jadi saya tambah jadwalnya.",
  },
] as const

const wordCount = (text: string) => text.split(" ").length

/** Posisi percakapan. `turn` sama dengan jumlah giliran berarti sesi selesai dan umpan balik tampil. */
export type TalkPosition = { turn: number; words: number }

const opening: TalkPosition = { turn: 0, words: 0 }
const lastTurn = interviewTurns.length - 1
const wholeTalk: TalkPosition = {
  turn: lastTurn,
  words: wordCount(interviewTurns[lastTurn]!.text),
}

/** Langkah berikutnya dan jeda sebelum langkah itu terjadi, dalam milidetik. */
export function nextTalkStep({ turn, words }: TalkPosition): {
  position: TalkPosition
  delay: number
} {
  const current = interviewTurns[turn]
  if (!current) return { position: opening, delay: 10_000 }
  if (words < wordCount(current.text))
    return {
      position: { turn, words: words + 1 },
      delay: words === 0 ? 800 : 270,
    }
  return {
    position: { turn: turn + 1, words: 0 },
    delay: turn === lastTurn ? 1800 : 700,
  }
}

function formatClock(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`
}

const bars = [0.45, 0.8, 0.6, 1, 0.7]

function SoundBars({ speaking, tone, flip }: { speaking: boolean; tone: string; flip?: boolean }) {
  return (
    <div className={cn("flex h-16 items-center gap-1 sm:gap-1.5", flip && "-scale-x-100")}>
      {bars.map((height, i) => (
        <motion.span
          key={i}
          initial={false}
          animate={speaking ? { scaleY: [0.16, height, 0.3, height * 0.75, 0.16] } : { scaleY: 0.14 }}
          transition={
            speaking
              ? {
                duration: 0.75 + i * 0.13,
                repeat: Infinity,
                ease: "easeInOut",
              }
              : { duration: 0.25 }
          }
          className={cn("h-full w-1.5 rounded-sm transition-colors duration-300 sm:w-2", speaking ? tone : "bg-ink/25")}
        />
      ))}
    </div>
  )
}

function Stage({
  turn,
  speaking,
  muted,
  person,
}: {
  turn: "ai" | "kamu"
  speaking: boolean
  muted: boolean
  person: Interviewer
}) {
  const ai = turn === "ai"
  const tone = ai ? "bg-blue" : "bg-green"
  return (
    <div className="flex flex-col items-center gap-2 py-4">
      <p
        className={cn(
          "scrawl flex items-center gap-2 rounded-xl border px-4 py-1 text-lg leading-snug font-bold transition-colors duration-300",
          muted ? "border-red/60 bg-red/20" : ai ? "border-blue/60 bg-blue/20" : "border-green/60 bg-green/20"
        )}
      >
        <span className={cn("h-2 w-2 rounded-full", muted ? "bg-red" : tone)} />
        {muted ? "Mikrofon dimatikan" : ai ? `${person.name} bicara` : "Giliran kamu bicara"}
      </p>

      <div className="flex items-center gap-5 sm:gap-7">
        <SoundBars speaking={speaking} tone={tone} flip />
        {/* Karakternya mengangguk hanya saat dia yang bicara. */}
        <div className="relative">
          <motion.div
            initial={false}
            animate={speaking && ai ? { y: [0, -6, 0, -3, 0] } : { y: 0 }}
            transition={speaking && ai ? { duration: 0.9, repeat: Infinity } : { duration: 0.25 }}
            className="relative size-32 sm:size-36"
          >
            <Image
              src={`/interviewers/${person.persona.toLowerCase()}.svg`}
              alt=""
              fill
              unoptimized
              className="object-contain object-bottom"
            />
          </motion.div>
          <span
            className={cn(
              "absolute right-0 bottom-0 grid size-9 place-items-center rounded-full border-2 border-ink bg-panel shadow-paper",
              muted ? "text-pen" : "text-ink"
            )}
          >
            {muted ? <FiMicOff className="size-4" /> : <FiMic className="size-4" />}
          </span>
        </div>
        <SoundBars speaking={speaking} tone={tone} />
      </div>
    </div>
  )
}

const controlClass =
  "scrawl inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl border-2 px-4 text-lg font-bold transition-[background-color,opacity,transform] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50"

/**
 * Ruang interview versi demo, meniru app/interview/[id]/live. Semua tombolnya
 * berfungsi; Mute Mic sekaligus menghentikan demo bagi yang terganggu gerak.
 */
function InterviewRoom({ person }: { person: Interviewer }) {
  const roomRef = useRef<HTMLDivElement>(null)
  const transcriptRef = useRef<HTMLDivElement>(null)
  const muteRef = useRef<HTMLButtonElement>(null)
  const replayRef = useRef<HTMLButtonElement>(null)
  const inView = useInView(roomRef, { amount: 0.35 })
  const reducedMotion = useReducedMotion()
  const [position, setPosition] = useState(opening)
  const [muted, setMuted] = useState(false)
  const [elapsed, setElapsed] = useState(0)

  const finished = position.turn > lastTurn
  const current = interviewTurns[Math.min(position.turn, lastTurn)]!
  const running = inView && !muted && !reducedMotion
  const speaking = running && !finished && position.words > 0 && position.words < wordCount(current.text)

  // Reduced motion langsung menampilkan percakapan utuh tanpa diputar.
  useEffect(() => {
    if (reducedMotion) setPosition(wholeTalk)
  }, [reducedMotion])

  useEffect(() => {
    if (!running) return
    const step = nextTalkStep(position)
    const timer = setTimeout(() => {
      if (step.position === opening) setElapsed(0)
      setPosition(step.position)
    }, step.delay)
    return () => clearTimeout(timer)
  }, [position, running])

  useEffect(() => {
    if (!running || finished) return
    const timer = setInterval(() => setElapsed((seconds) => seconds + 1), 1000)
    return () => clearInterval(timer)
  }, [finished, running])

  // Menggulir kotak transkripnya saja; scrollIntoView akan ikut menggeser halaman.
  useEffect(() => {
    const box = transcriptRef.current
    if (box)
      box.scrollTo({
        top: position.turn === 0 ? 0 : box.scrollHeight,
        behavior: reducedMotion ? "instant" : "smooth",
      })
  }, [position, reducedMotion])

  const focusNext = (target: React.RefObject<HTMLButtonElement | null>) =>
    requestAnimationFrame(() => target.current?.focus({ preventScroll: true }))

  // Di ponsel tombolnya di bawah panel, jadi umpan baliknya bisa muncul di luar layar.
  const showFeedback = () => {
    focusNext(replayRef)
    const room = roomRef.current
    if (room && room.getBoundingClientRect().top < 0)
      room.scrollIntoView({
        block: "start",
        behavior: reducedMotion ? "instant" : "smooth",
      })
  }

  const finishTurn = () => {
    setMuted(false)
    setPosition({ turn: position.turn + 1, words: 0 })
    if (position.turn === lastTurn) showFeedback()
  }
  const endSession = () => {
    setMuted(false)
    setPosition({ turn: lastTurn + 1, words: 0 })
    showFeedback()
  }
  const replay = () => {
    setElapsed(0)
    setPosition(reducedMotion ? wholeTalk : opening)
    focusNext(muteRef)
  }

  const messages = interviewTurns
    .slice(0, position.turn + 1)
    .map((turn, i) => ({
      ...turn,
      text: i < position.turn ? turn.text : turn.text.split(" ").slice(0, position.words).join(" "),
    }))
    .filter((message) => message.text)

  return (
    <div
      ref={roomRef}
      role="group"
      aria-label="Demo ruang interview"
      className="scroll-mt-20 rounded-2xl border-2 border-line bg-paper p-4 shadow-lift sm:p-6"
    >
      <div className="flex items-start justify-between gap-4 border-b border-ink/15 pb-4">
        <div>
          <p className="hand text-xl leading-tight font-bold sm:text-3xl">{sampleJobTitle}</p>
          <p className="scrawl text-lg leading-snug text-ink/75">Bicara langsung dengan AI</p>
        </div>
        <p className="scrawl shrink-0 rounded-xl border border-yellow/80 bg-yellow/40 px-3 py-1.5 text-base leading-tight font-bold">
          Sisa waktu{" "}
          <span className="font-sans text-sm tabular-nums">{formatClock(INTERVIEW_MAX_DURATION_SEC - elapsed)}</span>
        </p>
      </div>

      {/* Dua tampilan ditumpuk di sel yang sama agar tinggi panel tidak melompat. */}
      <div className="grid">
        <div
          className={cn(
            "col-start-1 row-start-1 min-w-0 transition-opacity duration-500",
            finished && "invisible opacity-0"
          )}
        >
          <div aria-hidden>
            <Stage turn={current.role} speaking={speaking} muted={muted} person={person} />

            <div className="rounded-2xl border border-line bg-panel p-4 shadow-paper">
              <div className="flex items-center justify-between border-b border-line pb-2">
                <p className="scrawl flex items-center gap-2 text-lg leading-tight font-bold text-ink/75">
                  <FiMessageSquare className="h-4 w-4 text-blue" />
                  Transkrip percakapan
                </p>
                <p className="scrawl text-base font-bold text-ink/75">{messages.length} pesan</p>
              </div>
              <div
                ref={transcriptRef}
                className="mt-3 h-[14.5rem] space-y-3 overflow-hidden max-[359px]:h-[17rem] sm:h-[12.5rem]"
              >
                {messages.map((message, i) => (
                  <motion.div
                    key={`${i}-${message.role}`}
                    initial={reducedMotion ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25 }}
                    className={cn(
                      "w-[88%] rounded-2xl border-2 px-4 py-2.5",
                      message.role === "ai" ? "border-blue/40 bg-blue/10" : "ml-auto border-line bg-paper"
                    )}
                  >
                    <p className="scrawl text-base leading-tight font-bold text-ink/75">
                      {message.role === "ai" ? person.name : "Kamu"}
                    </p>
                    <p className="mt-0.5 min-h-[3em] text-[0.9375rem] leading-normal font-semibold">{message.text}</p>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={finishTurn}
              disabled={current.role === "ai"}
              className={cn(controlClass, "border-ink bg-yellow enabled:hover:bg-yellow/80")}
            >
              <FiZap aria-hidden className="h-4 w-4" />
              Selesai menjawab
            </button>
            <button
              ref={muteRef}
              type="button"
              onClick={() => setMuted(!muted)}
              className={cn(
                controlClass,
                muted ? "border-pen bg-pen text-panel hover:bg-pen/90" : "border-ink/25 bg-panel hover:border-ink"
              )}
            >
              {muted ? <FiMicOff aria-hidden className="h-4 w-4" /> : <FiMic aria-hidden className="h-4 w-4" />}
              {muted ? "Nyalakan mic" : "Matikan mic"}
            </button>
            <button
              type="button"
              onClick={endSession}
              className={cn(controlClass, "border-pen bg-pen text-panel hover:bg-pen/90")}
            >
              <FiPhoneOff aria-hidden className="h-4 w-4" />
              Akhiri interview
            </button>
          </div>
        </div>

        <div
          className={cn(
            "col-start-1 row-start-1 flex min-w-0 flex-col justify-center gap-4 py-4 transition-opacity duration-500",
            !finished && "invisible opacity-0"
          )}
        >
          {/* Versi ringkas halaman hasil sungguhan (app/interview/[id]): skor, rangkuman, dua catatan. */}
          <div className="flex flex-col items-center gap-4 rounded-2xl border-2 border-line bg-panel p-4 text-center shadow-paper sm:flex-row sm:text-left">
            <ScoreGauge key={String(finished)} score={76} size={136} showLabel={false} className="shrink-0" />
            <div className="min-w-0">
              <span className="label inline-flex items-center gap-1 rounded-full border border-green/50 bg-green/20 px-2.5 py-0.5 text-xs font-bold text-green">
                <FiStar aria-hidden /> A-TIER SOLID
              </span>
              <p className="hand mt-1 text-2xl leading-tight font-bold">Rangkuman performa latihan</p>
              <p className="mt-1 text-sm leading-snug text-muted">
                Jawabanmu jelas dan relevan, tapi hasil kerjanya belum disebut.
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Sticky tone="green" rotate={-0.8} className="space-y-2">
              <p className="hand flex items-center gap-2 text-xl font-bold">
                <FiThumbsUp aria-hidden className="size-5 shrink-0 text-green" /> Poin bagus
              </p>
              <p className="flex items-start gap-2 text-sm leading-snug font-medium">
                <FiCheck aria-hidden className="mt-0.5 shrink-0 text-green" />
                Alasan memilih angka simpan langsung menjawab pertanyaan.
              </p>
            </Sticky>
            <Sticky tone="red" rotate={0.8} className="space-y-2">
              <p className="hand flex items-center gap-2 text-xl font-bold">
                <FiTarget aria-hidden className="size-5 shrink-0 text-red" /> Area upgrade
              </p>
              <p className="flex items-start gap-2 text-sm leading-snug font-medium">
                <FiTrendingUp aria-hidden className="mt-0.5 shrink-0 text-red" />
                Sebutkan hasilnya.
              </p>
              <p className="rounded-lg border border-line bg-paper/80 p-2 text-xs leading-snug text-muted italic">
                “Setelah jadwal resep ditambah, yang berubah adalah…”
              </p>
            </Sticky>
          </div>
          <button
            ref={replayRef}
            type="button"
            onClick={replay}
            className={cn(controlClass, "self-center border-ink/25 bg-panel hover:border-ink")}
          >
            <FiRotateCcw aria-hidden className="h-4 w-4" />
            Ulangi percakapan
          </button>
        </div>
      </div>
    </div>
  )
}

/** Pilihan pewawancara di landing; ruang demo di sebelahnya langsung berganti orang. */
function PersonaPicker({ value, onChange }: { value: InterviewPersona; onChange: (value: InterviewPersona) => void }) {
  return (
    <div role="group" aria-label="Pilih pewawancara untuk demo" className="mt-6 grid max-w-[30rem] grid-cols-4 gap-2">
      {INTERVIEW_PERSONAS.map((persona) => {
        const person = INTERVIEWERS[persona]
        const selected = persona === value
        return (
          <button
            key={persona}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(persona)}
            className={cn(
              "flex min-w-0 cursor-pointer flex-col items-center rounded-xl border-2 px-1 pt-1 pb-2 transition-[border-color,background-color,opacity]",
              selected ? "border-ink bg-paper" : "border-transparent opacity-60 hover:opacity-100"
            )}
          >
            <span className="relative block aspect-square w-full">
              <Image
                src={`/interviewers/${persona.toLowerCase()}.svg`}
                alt=""
                fill
                unoptimized
                className="object-contain object-bottom"
              />
            </span>
            <span className="hand mt-1 block text-base leading-none font-bold whitespace-nowrap">{person.name}</span>
            <span className="mt-1 text-xs font-semibold text-ink/75 capitalize">{persona.toLowerCase()}</span>
          </button>
        )
      })}
    </div>
  )
}

export function InterviewDemo() {
  const [persona, setPersona] = useState<InterviewPersona>("NETRAL")
  return (
    <section
      id="interview"
      aria-labelledby="judul-interview"
      className="scroll-mt-16 border-y border-line bg-panel py-20 lg:py-16"
    >
      <div className="shell grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] lg:items-center lg:gap-14">
        <div>
          <SplitText
            id="judul-interview"
            effect="speak"
            text="Latihan interview sebelum yang sungguhan"
            className="max-w-[16ch] text-4xl leading-[1.05] font-extrabold tracking-[-0.03em] text-balance sm:text-5xl"
          />
          <Reveal delay={700}>
            <p className="mt-5 max-w-[34rem] text-lg leading-relaxed text-ink/80">
              Pewawancara AI membaca CV dan lowonganmu, lalu bertanya lewat suara. Kamu menjawab lewat mikrofon, dan
              percakapannya tertulis di layar.
            </p>
            <p className="mt-4 max-w-[34rem] text-lg leading-relaxed text-ink/80">
              Pilih pewawancara yang santai, netral, tegas, atau menekan. Satu sesi paling lama{" "}
              {INTERVIEW_MAX_DURATION_SEC / 60} menit, lalu kamu menerima umpan balik tertulis.
            </p>
            <PersonaPicker value={persona} onChange={setPersona} />
          </Reveal>
        </div>

        <figure className="min-w-0">
          <Reveal>
            <InterviewRoom person={INTERVIEWERS[persona]} />
          </Reveal>
          <figcaption className="mt-3 text-sm text-ink/75">
            <span className="sr-only">
              {": "}
              {interviewTurns
                .map((turn) => `${turn.role === "ai" ? "Pewawancara" : "Kandidat"}: ${turn.text}`)
                .join(" ")}
            </span>
          </figcaption>
        </figure>
      </div>
    </section>
  )
}
