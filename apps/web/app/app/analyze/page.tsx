"use client"

import { Suspense, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { motion } from "framer-motion"
import {
  FiAlertTriangle,
  FiArrowRight,
  FiBriefcase,
  FiCheckCircle,
  FiClock,
  FiFileText,
  FiPlus,
  FiTrash2,
  FiZap,
} from "react-icons/fi"
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import type { PageMeta } from "@dilirik/shared"
import { api, errorMessage, type QuotaInfo } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Card, Sticky } from "@/components/ui/card"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { Pagination, useClampPage } from "@/components/ui/pagination"
import { useToast } from "@/components/ui/toast"
import { AnalyzeHubSkeleton, DraftCardsSkeleton } from "@/components/ui/skeletons"
import { useI18n } from "@/lib/i18n"
import { cn } from "@/lib/utils"

type SessionItem = {
  id: string
  step: "CV" | "JOB" | "REVIEW" | "REVISE" | "FINISH"
  status: "DRAFT" | "COMPLETED"
  analysisId: string | null
  cv: { id: string; title: string; version: number } | null
  job: { id: string; parsedJson: { jobTitle?: string; company?: string | null } } | null
  updatedAt: string
}

const STEPS: SessionItem["step"][] = ["CV", "JOB", "REVIEW", "REVISE", "FINISH"]

const STEP_NAMES: Record<SessionItem["step"], string> = {
  CV: "Pilih CV",
  JOB: "Lowongan",
  REVIEW: "Analisis",
  REVISE: "Revisi",
  FINISH: "Selesai",
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short" })
}

const DRAFT_PAGE_SIZE = 10
const DONE_PAGE_SIZE = 5

function useSessionPage(status: SessionItem["status"], page: number, limit: number) {
  return useQuery({
    queryKey: ["sessions", "list", status, page],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { data } = await api.get<{ sessions: SessionItem[]; meta: PageMeta }>("/api/sessions", {
        params: { status, page, limit },
      })
      return data
    },
  })
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05, delayChildren: 0.02 },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 10, scale: 0.99 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: "spring", stiffness: 350, damping: 26 },
  },
}

function AnalyzeHub() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { t } = useI18n()
  const { toast } = useToast()
  const queryClient = useQueryClient()
  const cvIdParam = searchParams.get("cvId")
  const jobIdParam = searchParams.get("jobId")
  const [sessionToDelete, setSessionToDelete] = useState<SessionItem | null>(null)

  const quotaQuery = useQuery({
    queryKey: ["quota"],
    queryFn: async () => {
      const { data } = await api.get<QuotaInfo>("/api/analyze/quota")
      return data
    },
  })
  const quota = quotaQuery.data ?? null
  const isQuotaExhausted = quota !== null && quota.quota !== null && (quota.remaining ?? 0) <= 0

  const [draftPage, setDraftPage] = useState(1)
  const [donePage, setDonePage] = useState(1)
  const draftsQuery = useSessionPage("DRAFT", draftPage, DRAFT_PAGE_SIZE)
  const doneQuery = useSessionPage("COMPLETED", donePage, DONE_PAGE_SIZE)
  useClampPage(draftPage, setDraftPage, draftsQuery.data?.meta)
  useClampPage(donePage, setDonePage, doneQuery.data?.meta)
  const listError = draftsQuery.error ?? doneQuery.error

  const startMutation = useMutation({
    mutationFn: async () => {
      if (isQuotaExhausted) {
        throw new Error("Kuota bulan ini habis. Draft sesi ini tersimpan aman.")
      }
      const { data } = await api.post<{ session: { id: string } }>("/api/sessions", {})
      const patchData: Record<string, unknown> = {}
      if (cvIdParam) patchData.cvId = cvIdParam
      if (jobIdParam) patchData.jobPostingId = jobIdParam
      if (cvIdParam && !jobIdParam) patchData.step = "JOB"
      if (cvIdParam && jobIdParam) patchData.step = "REVIEW"

      if (Object.keys(patchData).length > 0) {
        await api.patch(`/api/sessions/${data.session.id}`, patchData)
      }
      return data.session.id
    },
    onSuccess: (sessionId) => {
      queryClient.invalidateQueries({ queryKey: ["sessions"] })
      router.push(`/app/analyze/session/${sessionId}`)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/api/sessions/${id}`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sessions"] })
      toast("Draft sesi berhasil dihapus.", "success")
    },
    onError: (err) => toast(errorMessage(err), "error"),
  })

  const busy = startMutation.isPending
  const error = listError
    ? errorMessage(listError)
    : startMutation.error
      ? errorMessage(startMutation.error)
      : null

  const drafts = draftsQuery.data?.sessions ?? []
  const completed = doneQuery.data?.sessions ?? []

  const total = draftsQuery.data?.meta.total ?? 0
  const doneTotal = doneQuery.data?.meta.total ?? 0

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="mx-auto max-w-5xl space-y-8"
    >
      {/* Header: judul + aksi utama langsung terlihat, tanpa hero besar */}
      <motion.div variants={itemVariants} className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="hand flex items-center gap-2 text-3xl font-bold text-ink sm:text-4xl">
            Analisis Match CV <FiZap className="text-red h-6 w-6" aria-hidden="true" />
          </h1>
          <p className="scrawl text-muted text-lg">Skor match dan saran revisi untuk tiap lowongan.</p>
        </div>
        {!isQuotaExhausted && (
          <Button
            onClick={() => startMutation.mutate()}
            isLoading={busy}
            variant="danger"
            size="lg"
            tape="red"
            className="w-full font-bold sm:w-auto"
            icon={<FiPlus aria-hidden="true" />}
          >
            Analisis baru
          </Button>
        )}
      </motion.div>

      {error && (
        <p className="text-red text-sm font-semibold" role="alert">
          {error}
        </p>
      )}

      {isQuotaExhausted && (
        <motion.div variants={itemVariants}>
          <Sticky tone="red" className="flex flex-col items-center gap-3 py-5 text-center sm:flex-row sm:text-left">
            <FiAlertTriangle className="text-red h-8 w-8 shrink-0" aria-hidden="true" />
            <div className="flex-1">
              <h3 className="hand text-2xl font-bold">{t("quotaExhausted")}</h3>
              <p className="text-muted text-sm">Draft tetap aman dan bisa dilanjutkan setelah kuota ter-reset.</p>
            </div>
            <Link href="/pricing">
              <Button variant="danger" size="md">
                Upgrade ke Pro
              </Button>
            </Link>
          </Sticky>
        </motion.div>
      )}

      {/* Draft berjalan: kartu dengan indikator langkah */}
      <motion.section variants={itemVariants} className="space-y-3">
        <h2 className="hand flex items-center gap-2 text-2xl font-bold text-ink">
          <FiClock className="h-5 w-5" aria-hidden="true" /> Sedang berjalan
          <span className="label bg-yellow/40 rounded-md px-2 py-0.5 text-xs">{total}</span>
        </h2>

        {draftsQuery.isLoading ? (
          <DraftCardsSkeleton />
        ) : drafts.length === 0 ? (
          <Card className="py-6 text-center">
            <p className="scrawl text-muted text-lg">Belum ada draft. Mulai dari tombol Analisis baru.</p>
          </Card>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2">
            {drafts.map((s, i) => {
              const stepIndex = STEPS.indexOf(s.step)
              const blocked = isQuotaExhausted && !s.analysisId
              const jobTitle = s.job?.parsedJson?.jobTitle
              return (
                <Card
                  key={s.id}
                  tape={i % 3 === 0 ? "yellow" : i % 3 === 1 ? "blue" : "red"}
                  rotate={i % 2 === 0 ? 0.4 : -0.4}
                  className="flex flex-col gap-4 p-5 transition-shadow hover:shadow-lift"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="label text-ink font-bold">
                        {STEP_NAMES[s.step]} <span className="text-muted">({stepIndex + 1}/5)</span>
                      </span>
                      <span className="text-muted">{formatDate(s.updatedAt)}</span>
                    </div>
                    <div
                      className="flex gap-1"
                      role="img"
                      aria-label={`Langkah ${stepIndex + 1} dari 5: ${STEP_NAMES[s.step]}`}
                    >
                      {STEPS.map((step, k) => (
                        <span
                          key={step}
                          className={cn("h-1.5 flex-1 rounded-full", k <= stepIndex ? "bg-red" : "bg-line")}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <h3 className={cn("hand line-clamp-2 text-2xl font-bold leading-tight", jobTitle ? "text-ink" : "text-muted")}>
                      {jobTitle ?? "Lowongan belum dipilih"}
                    </h3>
                    {s.job?.parsedJson?.company && (
                      <p className="text-muted flex items-center gap-1.5 text-xs font-semibold">
                        <FiBriefcase className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{s.job.parsedJson.company}</span>
                      </p>
                    )}
                    <p className="text-muted flex items-center gap-1.5 text-xs font-semibold">
                      <FiFileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{s.cv ? `${s.cv.title} (v${s.cv.version})` : "CV belum dipilih"}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      href={blocked ? "/pricing" : `/app/analyze/session/${s.id}`}
                      onClick={() => {
                        if (blocked) toast("Kuota bulan ini habis. Draft tersimpan aman.", "error")
                      }}
                      className="flex-1"
                    >
                      <Button
                        size="sm"
                        variant={blocked ? "secondary" : "primary"}
                        icon={<FiArrowRight />}
                        className="w-full"
                      >
                        {blocked ? "Butuh kuota" : "Lanjutkan"}
                      </Button>
                    </Link>
                    <button
                      type="button"
                      onClick={() => setSessionToDelete(s)}
                      aria-label="Hapus draft"
                      title="Hapus draft"
                      className="text-red hover:bg-red/10 focus-visible:outline-red grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-lg focus-visible:outline-2"
                    >
                      <FiTrash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </Card>
              )
            })}
          </div>
        )}
        <Pagination meta={draftsQuery.data?.meta} onPageChange={setDraftPage} disabled={draftsQuery.isFetching} />
      </motion.section>

      {/* Riwayat selesai: kartu kecil, satu klik membuka hasil */}
      {completed.length > 0 && (
        <motion.section variants={itemVariants} className="space-y-3">
          <h2 className="hand flex items-center gap-2 text-2xl font-bold text-ink">
            <FiCheckCircle className="text-green h-5 w-5" aria-hidden="true" /> Selesai
            <span className="label bg-green/15 text-green rounded-md px-2 py-0.5 text-xs">{doneTotal}</span>
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {completed.map((s) => (
              <Link
                key={s.id}
                href={s.analysisId ? `/app/analyze/${s.analysisId}` : `/app/analyze/session/${s.id}`}
                className="group focus-visible:outline-ink block min-w-0 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <Card className="flex h-full flex-col justify-between gap-3 p-4 transition-all group-hover:-translate-y-0.5 group-hover:border-ink group-hover:shadow-lift">
                  <div className="space-y-1">
                    <h3 className="hand line-clamp-2 text-xl font-bold leading-tight text-ink">
                      {s.job?.parsedJson?.jobTitle ?? "Lowongan"}
                    </h3>
                    {s.job?.parsedJson?.company && (
                      <p className="text-muted truncate text-xs font-semibold">{s.job.parsedJson.company}</p>
                    )}
                  </div>
                  <div className="text-muted flex items-center justify-between gap-2 text-xs">
                    <span className="flex min-w-0 items-center gap-1.5">
                      <FiFileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{s.cv ? s.cv.title : "CV"}</span>
                    </span>
                    <span className="shrink-0">{formatDate(s.updatedAt)}</span>
                  </div>
                  <span className="label text-ink inline-flex items-center gap-1 text-xs font-bold group-hover:underline">
                    {s.analysisId ? "Lihat hasil" : "Lihat sesi"} <FiArrowRight aria-hidden="true" />
                  </span>
                </Card>
              </Link>
            ))}
          </div>
          <Pagination meta={doneQuery.data?.meta} onPageChange={setDonePage} disabled={doneQuery.isFetching} />
        </motion.section>
      )}

      {/* Konfirmasi hapus draft */}
      <ConfirmDialog
        open={sessionToDelete !== null}
        onOpenChange={(open) => {
          if (!open) setSessionToDelete(null)
        }}
        title="Hapus draft sesi ini?"
        description="CV & lowongan tersimpan tidak ikut terhapus."
        confirmLabel="Ya, hapus draft"
        onConfirm={async () => {
          if (sessionToDelete) await deleteMutation.mutateAsync(sessionToDelete.id).catch(() => { })
        }}
      />
    </motion.div>
  )
}

export default function AnalyzePage() {
  return (
    <Suspense fallback={<AnalyzeHubSkeleton />}>
      <AnalyzeHub />
    </Suspense>
  )
}
