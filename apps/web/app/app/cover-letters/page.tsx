"use client"

import { useState, useEffect, Suspense } from "react"
import { useSearchParams } from "next/navigation"
import { keepPreviousData, useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { motion } from "framer-motion"
import { FiPlus, FiSearch, FiZap, FiX } from "react-icons/fi"
import { api, errorMessage, type QuotaInfo } from "@/lib/api"
import { useI18n } from "@/lib/i18n"
import { Button } from "@/components/ui/button"
import { CoverLetterCardsSkeleton, CoverLetterListSkeleton } from "@/components/ui/skeletons"
import { EmptyState } from "@/components/ui/empty-state"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { Pagination, useClampPage } from "@/components/ui/pagination"
import { useToast } from "@/components/ui/toast"
import { CoverLetterCard } from "@/components/cover-letters/cover-letter-card"
import { GenerateCoverLetterModal } from "@/components/cover-letters/generate-modal"
import {
  type CoverLetterDto,
  type PageMeta,
} from "@dilirik/shared"
import { cn } from "@/lib/utils"

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05, delayChildren: 0.02 },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 12, scale: 0.98 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: "spring", stiffness: 350, damping: 25 },
  },
}

function CoverLettersContent() {
  const searchParams = useSearchParams()
  const { lang } = useI18n()
  const { toast } = useToast()
  const queryClient = useQueryClient()

  // Modal & Dialog state
  const [modalOpen, setModalOpen] = useState(false)
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null)

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedTemplateFilter, setSelectedTemplateFilter] = useState<string>("all")
  const [selectedLangFilter, setSelectedLangFilter] = useState<string>("all")

  const initialCvId = searchParams.get("cvId")
  const initialJobId = searchParams.get("jobId")

  // Auto-open modal if query params present (e.g. redirected from CV or Job page)
  useEffect(() => {
    if (initialCvId || initialJobId) {
      setModalOpen(true)
    }
  }, [initialCvId, initialJobId])

  // Pencarian menunggu user berhenti mengetik supaya tidak query per huruf
  const [debouncedSearch, setDebouncedSearch] = useState("")
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchQuery])

  // Query: Cover Letters List (filter & pencarian dijalankan di server)
  const [page, setPage] = useState(1)
  const listQuery = useQuery({
    queryKey: ["cover-letters", "list", page, debouncedSearch, selectedTemplateFilter, selectedLangFilter],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const res = await api.get<{ coverLetters: CoverLetterDto[]; meta: PageMeta }>("/api/cover-letters", {
        params: {
          page,
          q: debouncedSearch || undefined,
          template: selectedTemplateFilter === "all" ? undefined : selectedTemplateFilter,
          language: selectedLangFilter === "all" ? undefined : selectedLangFilter,
        },
      })
      return res.data
    },
  })
  const meta = listQuery.data?.meta
  useClampPage(page, setPage, meta)

  // Query: Quota Info
  const quotaQuery = useQuery({
    queryKey: ["cover-letter-quota"],
    queryFn: async () => {
      const res = await api.get<QuotaInfo>("/api/cover-letters/quota")
      return res.data
    },
  })

  // Mutation: Delete Cover Letter
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/api/cover-letters/${id}`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cover-letters"] })
      toast(
        lang === "id" ? "Surat lamaran berhasil dihapus" : "Cover letter deleted successfully",
        "success"
      )
      setDeleteTargetId(null)
    },
    onError: (err) => {
      toast(errorMessage(err), "error")
    },
  })

  const coverLetters = listQuery.data?.coverLetters ?? []
  const quota = quotaQuery.data

  const isFilterActive = searchQuery.trim() !== "" || selectedTemplateFilter !== "all" || selectedLangFilter !== "all"

  function handleDeleteClick(id: string, e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    setDeleteTargetId(id)
  }

  function resetFilters() {
    setPage(1)
    setSearchQuery("")
    setSelectedTemplateFilter("all")
    setSelectedLangFilter("all")
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="mx-auto max-w-6xl space-y-6"
    >
      {/* Header: judul, kuota, dan aksi utama dalam satu blok */}
      <motion.header variants={itemVariants} className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="hand text-3xl font-bold text-ink sm:text-4xl">
            {lang === "id" ? "Surat Lamaran" : "Cover Letters"}
          </h1>
          {quota && (
            <p className="text-muted mt-1 flex items-center gap-1.5 text-xs font-bold">
              <FiZap className="text-yellow h-3.5 w-3.5" aria-hidden="true" />
              {quota.quota === null
                ? "Unlimited"
                : `${quota.used}/${quota.quota} ${lang === "id" ? "gratis bulan ini" : "free this month"}`}
            </p>
          )}
        </div>

        <Button
          variant="yellow"
          size="lg"
          icon={<FiPlus />}
          tape="yellow"
          onClick={() => setModalOpen(true)}
          className="w-full font-bold sm:w-auto"
        >
          {lang === "id" ? "Buat surat baru" : "New cover letter"}
        </Button>
      </motion.header>

      {/* Cari + filter gaya, satu baris */}
      {(coverLetters.length > 0 || isFilterActive) && (
        <motion.div variants={itemVariants} className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1">
            <FiSearch
              className="text-muted pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label={lang === "id" ? "Cari surat lamaran" : "Search cover letters"}
              placeholder={lang === "id" ? "Cari posisi atau perusahaan" : "Search job or company"}
              className="bg-paper border-line text-ink placeholder:text-muted/60 focus:border-ink w-full rounded-xl border-2 py-2 pl-10 pr-9 text-sm font-semibold outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label={lang === "id" ? "Hapus pencarian" : "Clear search"}
                className="hover:bg-line/40 text-muted hover:text-ink absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-full p-1 transition-colors"
              >
                <FiX className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="-mx-1 flex items-center gap-1.5 overflow-x-auto px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label={lang === "id" ? "Filter gaya" : "Style filter"}>
            {(
              [
                ["all", lang === "id" ? "Semua" : "All"],
                ["professional", lang === "id" ? "Profesional" : "Professional"],
                ["modern", "Modern"],
                ["creative", lang === "id" ? "Kreatif" : "Creative"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={selectedTemplateFilter === key}
                onClick={() => {
                  setSelectedTemplateFilter(key)
                  setPage(1)
                }}
                className={cn(
                  "label shrink-0 cursor-pointer select-none rounded-lg border px-3 py-1.5 text-xs font-bold transition-all",
                  selectedTemplateFilter === key
                    ? "bg-ink text-paper border-ink"
                    : "bg-paper text-muted border-line hover:border-ink/60 hover:text-ink"
                )}
              >
                {label}
              </button>
            ))}
            {isFilterActive && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-red flex shrink-0 cursor-pointer items-center gap-1 px-2 text-xs font-bold hover:underline"
              >
                <FiX className="h-3.5 w-3.5" aria-hidden="true" /> Reset
              </button>
            )}
          </div>
        </motion.div>
      )}

      {/* Main Cover Letters Showcase Grid */}
      {listQuery.isLoading ? (
        <CoverLetterCardsSkeleton />
      ) : coverLetters.length === 0 && !isFilterActive ? (
        <motion.div variants={itemVariants}>
          <EmptyState
            title={lang === "id" ? "Belum ada surat lamaran" : "No cover letters yet"}
            ctaLabel={lang === "id" ? "Buat Surat Lamaran Pertama" : "Create First Cover Letter"}
            ctaHref="#"
            onCtaClick={() => setModalOpen(true)}
          />
        </motion.div>
      ) : coverLetters.length === 0 ? (
        <motion.div variants={itemVariants} className="text-center py-12 space-y-3">
          <div className="inline-block bg-panel border-2 border-line p-4 rounded-full shadow-paper">
            <FiSearch className="text-muted h-6 w-6" aria-hidden="true" />
          </div>
          <h3 className="hand text-2xl font-bold text-ink">
            {lang === "id" ? "Tidak ada hasil pencarian" : "No matching cover letters"}
          </h3>
          <p className="text-xs text-muted">
            {lang === "id"
              ? "Coba ubah kata kunci pencarian atau reset filter di atas."
              : "Try adjusting your search terms or reset the filters above."}
          </p>
          <Button variant="secondary" size="sm" onClick={resetFilters}>
            {lang === "id" ? "Reset Filter" : "Reset Filters"}
          </Button>
        </motion.div>
      ) : (
        <motion.div variants={itemVariants} className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {coverLetters.map((cl, idx) => (
            <CoverLetterCard
              key={cl.id}
              coverLetter={cl}
              index={idx}
              lang={lang}
              onDeleteClick={handleDeleteClick}
              isDeleting={deleteMutation.isPending && deleteTargetId === cl.id}
            />
          ))}
        </motion.div>
      )}

      <Pagination meta={meta} onPageChange={setPage} disabled={listQuery.isFetching} lang={lang} />

      {/* Generator Modal Component */}
      <GenerateCoverLetterModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        initialCvId={initialCvId}
        initialJobId={initialJobId}
        lang={lang}
      />

      {/* Confirm Delete Dialog */}
      <ConfirmDialog
        open={deleteTargetId !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTargetId(null)
        }}
        title={lang === "id" ? "Hapus Surat Lamaran?" : "Delete Cover Letter?"}
        description={
          lang === "id"
            ? "Surat lamaran ini akan dihapus secara permanen. Tindakan ini tidak dapat dibatalkan."
            : "This cover letter will be permanently deleted. This action cannot be undone."
        }
        confirmLabel={lang === "id" ? "Ya, Hapus" : "Yes, Delete"}
        cancelLabel={lang === "id" ? "Batal" : "Cancel"}
        onConfirm={async () => {
          if (deleteTargetId) {
            await deleteMutation.mutateAsync(deleteTargetId)
          }
        }}
      />
    </motion.div>
  )
}

export default function CoverLettersPage() {
  return (
    <Suspense fallback={<CoverLetterListSkeleton />}>
      <CoverLettersContent />
    </Suspense>
  )
}
