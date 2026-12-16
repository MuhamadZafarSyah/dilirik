"use client"

import Link from "next/link"
import { motion } from "framer-motion"
import { FiBriefcase, FiClock, FiTrash2 } from "react-icons/fi"
import {
  COVER_LETTER_TEMPLATE_LABELS,
  scoreTone,
  type CoverLetterDto,
  type CoverLetterTemplate,
} from "@dilirik/shared"
import { Polaroid } from "@/components/ui/card"
import { cn } from "@/lib/utils"

const tapeColors = ["yellow", "blue", "red"] as const
const scoreText = { red: "text-red border-red/40 bg-red/10", yellow: "text-yellow border-yellow/50 bg-yellow/10", green: "text-green border-green/40 bg-green/10" } as const

export function getJobDetails(
  cl: {
    text?: string | null
    jobPosting?: {
      title?: string | null
      company?: string | null
      parsedJson?: any
    } | null
  },
  lang: "id" | "en" = "id"
) {
  const parsed = cl?.jobPosting?.parsedJson

  const jobTitle =
    parsed?.jobTitle ||
    cl?.jobPosting?.title ||
    parsed?.title ||
    (lang === "id" ? "Posisi Pekerjaan" : "Job Position")

  let company = parsed?.company || cl?.jobPosting?.company || ""

  if (!company && cl?.text) {
    const matchGreeting = cl.text.match(
      /Kepada\s+(?:Tim\s+Rekrutmen|HRD|Hiring\s+Manager|Rekrutmen)\s+([^,\n]+)/i
    )
    if (matchGreeting?.[1]) {
      company = matchGreeting[1].trim()
    } else {
      const matchMelamar = cl.text.match(/melamar\s+posisi\s+.*?\s+di\s+([^,.\n]+)/i)
      if (matchMelamar?.[1]) {
        company = matchMelamar[1].trim()
      }
    }
  }

  if (!company) {
    company = lang === "id" ? "Perusahaan" : "Company"
  }

  const level = parsed?.level || null

  return { jobTitle, company, level }
}

export function CoverLetterCard({
  coverLetter: cl,
  index,
  lang,
  onDeleteClick,
  isDeleting = false,
}: {
  coverLetter: CoverLetterDto
  index: number
  lang: "id" | "en"
  onDeleteClick: (id: string, e: React.MouseEvent) => void
  isDeleting?: boolean
}) {
  const { jobTitle, company, level } = getJobDetails(cl, lang)
  const templateKey = (cl.template as CoverLetterTemplate) || "professional"
  const templateObj = COVER_LETTER_TEMPLATE_LABELS[templateKey]
  const templateLabel = templateObj ? (lang === "id" ? templateObj.id : templateObj.en) : cl.template

  const rotate = (index % 3 === 0 ? -1 : index % 2 === 0 ? 1 : 0) * 0.75
  const tape = tapeColors[index % tapeColors.length]!

  const score = cl.relevanceScore

  // Seluruh kartu bisa diklik lewat tautan judul (after:inset-0); tombol hapus berada di atasnya (z-10)
  // sehingga tidak ada tombol di dalam tautan.
  return (
    <Polaroid
      rotate={rotate}
      tape={tape}
      className="group bg-panel border-line hover:border-ink relative flex h-full flex-col gap-4 border-2 p-5 transition-all hover:-translate-y-0.5"
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <h3 className="hand text-2xl font-bold leading-tight text-ink">
            <Link
              href={`/app/cover-letters/${cl.id}`}
              className="line-clamp-2 after:absolute after:inset-0 after:content-[''] focus-visible:outline-none group-focus-within:text-blue group-hover:text-blue"
            >
              {jobTitle}
            </Link>
          </h3>
          <p className="text-muted flex items-center gap-1.5 text-xs font-bold">
            <FiBriefcase className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{level ? `${company} · ${level}` : company}</span>
          </p>
        </div>

        {score !== null && (
          <span
            className={cn(
              "font-sans grid h-12 w-12 shrink-0 place-items-center rounded-full border-2 text-base font-extrabold leading-none tabular-nums",
              scoreText[scoreTone(score)]
            )}
            title={lang === "id" ? "Skor kecocokan" : "Match score"}
          >
            {score}
          </span>
        )}
      </div>

      <p className="text-muted line-clamp-2 text-sm leading-relaxed">{cl.text}</p>

      <div className="border-line/60 mt-auto flex items-center justify-between gap-2 border-t pt-3 text-xs font-bold">
        <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1">
          <span className="bg-paper border-line text-ink rounded-md border px-2 py-0.5">{templateLabel}</span>
          <span className="bg-ink text-paper rounded-md px-1.5 py-0.5">{cl.language.toUpperCase()}</span>
          <span className="text-muted ml-1 flex items-center gap-1 whitespace-nowrap">
            <FiClock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {new Date(cl.createdAt).toLocaleDateString(lang === "id" ? "id-ID" : "en-US", {
              day: "numeric",
              month: "short",
            })}
          </span>
        </div>

        <button
          type="button"
          onClick={(e) => onDeleteClick(cl.id, e)}
          disabled={isDeleting}
          className="hover:bg-red/15 text-muted hover:text-red focus-visible:outline-red relative z-10 shrink-0 cursor-pointer rounded-lg p-1.5 transition-colors focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-50"
          aria-label={lang === "id" ? "Hapus surat" : "Delete letter"}
          title={lang === "id" ? "Hapus" : "Delete"}
        >
          <FiTrash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </Polaroid>
  )
}


