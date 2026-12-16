"use client"

import { use, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import type { Gap, Suggestion } from "@dilirik/shared"
import { api, errorMessage } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Card, Sticky } from "@/components/ui/card"
import { CopyButton } from "@/components/ui/copy-button"
import { ScoreGauge } from "@/components/ui/gauge"
import { AnalysisResultSkeleton } from "@/components/ui/skeletons"
import { useI18n } from "@/lib/i18n"
import { FIXABILITY_ICONS, FIXABILITY_LABELS } from "@/components/session/types"
import {
  FiArrowLeft,
  FiBookmark,
  FiChevronDown,
  FiCompass,
  FiCrosshair,
  FiEdit3,
  FiInfo,
} from "react-icons/fi"

type AnalysisDetail = {
  id: string
  cvId: string
  jobPostingId: string
  matchScore: number
  gapsJson: Gap[]
  suggestionsJson: {
    suggestions: Suggestion[]
    rejected?: Array<{ suggestion: Suggestion; reason: string }>
    careerNote?: string
    mode?: string
  }
  language: string
  createdAt: string
  cv: { id: string; title: string; version: number }
}

/** Nama pendek strategi; kalimat lengkapnya jadi tooltip supaya halaman tidak penuh teks. */
const MODE_LABELS: Record<string, { short: string; hint: string }> = {
  optimize: { short: "Optimasi", hint: "CV sudah satu bidang dengan lowongan" },
  reframe: { short: "Reposisi", hint: "Cocok sebagian, tonjolkan pengalaman yang bisa dipindahkan" },
  honest_pivot: { short: "Pivot jujur", hint: "Beda bidang, hanya saran jembatan" },
}

/** Tandai kata di `after` yang tidak ada di `before` (LCS per kata), agar perubahan langsung terlihat. */
function markChanges(before: string | undefined, after: string): Array<{ text: string; added: boolean }> {
  const b = (before ?? "").split(/\s+/).filter(Boolean)
  const a = after.split(/\s+/).filter(Boolean)
  if (b.length === 0 || a.length * b.length > 40_000) return a.map((text) => ({ text, added: false }))

  const w = a.length + 1
  const dp = new Array<number>((b.length + 1) * w).fill(0)
  const at = (i: number, j: number) => dp[i * w + j] ?? 0
  for (let i = b.length - 1; i >= 0; i--) {
    for (let j = a.length - 1; j >= 0; j--) {
      dp[i * w + j] = b[i] === a[j] ? at(i + 1, j + 1) + 1 : Math.max(at(i + 1, j), at(i, j + 1))
    }
  }
  const kept = new Set<number>()
  let i = 0
  let j = 0
  while (i < b.length && j < a.length) {
    if (b[i] === a[j]) {
      kept.add(j)
      i++
      j++
    } else if (at(i + 1, j) >= at(i, j + 1)) i++
    else j++
  }
  return a.map((text, idx) => ({ text, added: !kept.has(idx) }))
}

function Chip({ children, tone = "plain" }: { children: React.ReactNode; tone?: "plain" | "ink" | "red" | "yellow" }) {
  const tones = {
    plain: "border-line bg-paper text-muted",
    ink: "border-ink bg-ink text-paper",
    red: "border-red/40 bg-red/10 text-red",
    yellow: "border-yellow/70 bg-yellow/30 text-ink",
  }
  return (
    <span className={`label inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-bold ${tones[tone]}`}>
      {children}
    </span>
  )
}

/** Satu gap: baris ringkas (nama + label), detail baru terbuka saat diklik. */
function GapRow({ gap, tone }: { gap: Gap; tone: "red" | "yellow" }) {
  const Icon = gap.fixability ? FIXABILITY_ICONS[gap.fixability] : undefined
  const fixLabel = gap.fixability ? FIXABILITY_LABELS[gap.fixability] : undefined
  return (
    <details className="group border-line bg-paper rounded-xl border-2 open:border-ink">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl px-3 py-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink [&::-webkit-details-marker]:hidden">
        <span className="hand min-w-0 flex-1 text-xl leading-tight">{gap.skill}</span>
        {gap.severity === "must" ? <Chip tone={tone === "red" ? "red" : "yellow"}>wajib</Chip> : gap.severity ? <Chip>nice-to-have</Chip> : null}
        {Icon && fixLabel ? (
          <span className="text-muted" title={fixLabel}>
            <Icon className="h-4 w-4" aria-label={fixLabel} />
          </span>
        ) : null}
        <FiChevronDown className="text-muted h-4 w-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="space-y-2 px-3 pb-3 text-sm">
        <p>{gap.explanation}</p>
        <p className="bg-panel flex gap-2 rounded-lg p-2.5 text-xs font-semibold">
          <FiInfo className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {gap.advice}
        </p>
        {fixLabel ? <p className="label text-muted text-[11px]">{fixLabel}</p> : null}
      </div>
    </details>
  )
}

/** Hasil analisis: skor + aksi di atas, gap yang bisa dibuka satu per satu, saran dengan perubahan yang disorot. */
export default function AnalysisResultPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const { t } = useI18n()
  const [analysis, setAnalysis] = useState<AnalysisDetail | null>(null)
  const [applying, setApplying] = useState(false)
  const [newText, setNewText] = useState("")
  const [showApply, setShowApply] = useState(false)
  const [noteOpen, setNoteOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api.get<{ analysis: AnalysisDetail }>(`/api/analyze/${id}`)
      .then(async (r) => {
        setAnalysis(r.data.analysis)
        const cv = await api.get(`/api/cv/${r.data.analysis.cvId}`)
        setNewText(cv.data.cv.rawText)
      })
      .catch(() => router.push("/app/analyze"))
  }, [id, router])

  const suggestions = analysis?.suggestionsJson.suggestions ?? []
  const diffs = useMemo(() => suggestions.map((s) => markChanges(s.before, s.after)), [suggestions])

  if (!analysis) return <AnalysisResultSkeleton />

  const realGaps = analysis.gapsJson.filter((g) => g.type === "real")
  const presentationGaps = analysis.gapsJson.filter((g) => g.type === "presentation")
  const careerNote = analysis.suggestionsJson.careerNote
  const mode = analysis.suggestionsJson.mode ? MODE_LABELS[analysis.suggestionsJson.mode] : undefined
  const longNote = (careerNote?.length ?? 0) > 200

  async function applySuggestions() {
    setApplying(true)
    setError(null)
    try {
      const { data } = await api.post(`/api/analyze/${id}/apply`, { newRawText: newText })
      router.push(`/app/cv/${data.cv.id}/compare?with=${analysis!.cvId}`)
    } catch (err) {
      setError(errorMessage(err))
      setApplying(false)
    }
  }

  async function saveToTracker() {
    try {
      const { data } = await api.post("/api/applications", {
        cvId: analysis!.cvId,
        jobPostingId: analysis!.jobPostingId,
        analysisId: analysis!.id,
      })
      router.push(`/app/applications/${data.application.id}`)
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <Link href="/app/analyze" className="label text-muted hover:text-ink inline-flex items-center gap-1 text-xs font-bold">
        <FiArrowLeft aria-hidden="true" /> Analisis lain
      </Link>

      {/* Ringkasan: skor, ikhtisar jumlah, dan aksi utama */}
      <Card tape="blue" className="flex flex-col items-center gap-6 p-6 md:flex-row md:items-center">
        <ScoreGauge score={analysis.matchScore} />
        <div className="min-w-0 flex-1 space-y-3 text-center md:text-left">
          <div>
            <h1 className="hand text-4xl">Hasil analisis</h1>
            <p className="text-muted mt-1 truncate text-xs" title={analysis.cv.title}>
              {analysis.cv.title} (v{analysis.cv.version})
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2 md:justify-start">
            <a href="#gap" className="rounded-md focus-visible:outline-2 focus-visible:outline-ink">
              <Chip tone="red">{realGaps.length} perlu upskill</Chip>
            </a>
            <a href="#gap" className="rounded-md focus-visible:outline-2 focus-visible:outline-ink">
              <Chip tone="yellow">{presentationGaps.length} perlu ditonjolkan</Chip>
            </a>
            <a href="#saran" className="rounded-md focus-visible:outline-2 focus-visible:outline-ink">
              <Chip tone="ink">{suggestions.length} saran revisi</Chip>
            </a>
            {mode ? (
              <span title={mode.hint}>
                <Chip>Strategi: {mode.short}</Chip>
              </span>
            ) : null}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-center md:justify-start">
            <Button icon={<FiEdit3 />} onClick={() => setShowApply((v) => !v)} disabled={suggestions.length === 0 && !showApply}>
              {t("applySuggestion")}
            </Button>
            <Button variant="secondary" icon={<FiBookmark />} onClick={saveToTracker}>
              {t("saveToTracker")}
            </Button>
          </div>
        </div>
      </Card>

      {error ? <p className="text-red text-sm" role="alert">{error}</p> : null}

      {/* Catatan jujur: tiga baris dulu, sisanya bisa dibuka */}
      {careerNote ? (
        <Sticky tone="yellow">
          <p className="label inline-flex items-center gap-1.5 text-xs font-bold uppercase">
            <FiCompass aria-hidden="true" /> Catatan jujur Dilirik
          </p>
          <p className={`mt-1 text-sm ${longNote && !noteOpen ? "line-clamp-3" : ""}`}>{careerNote}</p>
          {longNote ? (
            <button
              type="button"
              onClick={() => setNoteOpen((v) => !v)}
              aria-expanded={noteOpen}
              className="label mt-1 cursor-pointer text-xs font-bold underline"
            >
              {noteOpen ? "Ringkas" : "Selengkapnya"}
            </button>
          ) : null}
        </Sticky>
      ) : null}

      {/* Editor terapkan saran, jadi versi baru */}
      {showApply ? (
        <Card className="space-y-3">
          <p className="hand text-2xl">Edit CV, simpan sebagai versi baru</p>
          <label htmlFor="cv-text" className="sr-only">Teks CV</label>
          <textarea
            id="cv-text"
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            rows={16}
            className="border-line bg-paper w-full rounded-md border-2 p-3 font-mono text-xs outline-none focus:border-ink"
          />
          <Button onClick={applySuggestions} disabled={applying}>
            {applying ? "Menyimpan…" : "Simpan sebagai versi baru"}
          </Button>
        </Card>
      ) : null}

      {/* Gap */}
      <section id="gap" className="scroll-mt-20 space-y-4">
        <h2 className="hand text-3xl">Gap</h2>
        {realGaps.length === 0 && presentationGaps.length === 0 ? (
          <p className="text-muted text-sm">Tidak ada gap. CV-mu sudah menjawab requirement lowongan.</p>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {[
              { key: "real", title: "Perlu upskill", hint: "Butuh pengalaman baru", gaps: realGaps, tone: "red" as const },
              { key: "presentation", title: "Perlu ditonjolkan", hint: "Sudah kamu punya, tulis lebih jelas", gaps: presentationGaps, tone: "yellow" as const },
            ].map((group) => (
              <div key={group.key} className="space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="scrawl text-xl">{group.title} ({group.gaps.length})</h3>
                  <span className="text-muted text-xs">{group.hint}</span>
                </div>
                {group.gaps.length === 0 ? <p className="text-muted text-sm">Tidak ada.</p> : null}
                {group.gaps.map((gap, i) => (
                  <GapRow key={`${group.key}-${i}`} gap={gap} tone={group.tone} />
                ))}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Saran: kata baru disorot, teks asli disimpan di balik tombol */}
      <section id="saran" className="scroll-mt-20 space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="hand text-3xl">Saran revisi ({suggestions.length})</h2>
          <span className="text-muted text-xs">Sudah lolos cek fakta CV</span>
        </div>

        {suggestions.length === 0 ? (
          <p className="text-muted text-sm">Tidak ada revisi yang jujur dan relevan untuk lowongan ini. Lihat catatan jujur di atas.</p>
        ) : null}

        {suggestions.map((s, i) => (
          <Card key={i} className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Chip tone="ink">{s.section}</Chip>
              {s.targetRequirement ? (
                <Chip tone="yellow">
                  <FiCrosshair className="h-3 w-3" aria-hidden="true" /> {s.targetRequirement}
                </Chip>
              ) : null}
            </div>

            <p className="text-sm leading-relaxed font-semibold">
              {(diffs[i] ?? []).map((w, k) => (
                <span key={k}>
                  {w.added ? <mark className="bg-yellow/50 rounded-sm px-0.5 text-ink">{w.text}</mark> : w.text}{" "}
                </span>
              ))}
            </p>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <CopyButton text={s.after} label="salin teks revisi" />
              {s.before || s.basedOnFacts.length > 0 ? (
                <details className="group text-xs">
                  <summary className="label text-muted hover:text-ink inline-flex cursor-pointer list-none items-center gap-1 font-bold [&::-webkit-details-marker]:hidden">
                    Lihat teks asli
                    <FiChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" aria-hidden="true" />
                  </summary>
                  <div className="text-muted bg-panel mt-2 basis-full space-y-1 rounded-lg p-2.5">
                    {s.before ? <p className="line-through">{s.before}</p> : null}
                    {s.basedOnFacts.length > 0 ? <p>Dasar fakta: {s.basedOnFacts.join("; ")}</p> : null}
                  </div>
                </details>
              ) : null}
            </div>
          </Card>
        ))}

        {suggestions.length > 0 ? (
          <p className="text-muted flex gap-1.5 text-xs">
            <FiInfo className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Tempel teks revisi ke file Word atau Canva aslimu agar desain tetap utuh.
          </p>
        ) : null}
      </section>
    </div>
  )
}
