"use client"

import { Suspense, useEffect, useState, type ReactNode } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { AnimatePresence, motion } from "framer-motion"
import { FiArrowLeft, FiBriefcase, FiCheck, FiFileText, FiGlobe, FiMic, FiSearch } from "react-icons/fi"
import type { InterviewPersona } from "@dilirik/shared"
import { api, errorMessage } from "@/lib/api"
import { useCvPicker, useJobPicker, type CvOptionItem, type JobOptionItem } from "@/lib/picker-queries"
import { useI18n } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Sticky } from "@/components/ui/card"
import { EmptyState } from "@/components/ui/empty-state"
import { Pagination, useClampPage } from "@/components/ui/pagination"
import { InterviewNewSkeleton, PickerRowsSkeleton } from "@/components/ui/skeletons"
import { INTERVIEWERS, InterviewerCarousel } from "@/components/interview/interviewer-carousel"
import { QuestTrack } from "@/components/interview/quest-track"

type Lang = "id" | "en"

const t = (lang: Lang, id: string, en: string) => (lang === "id" ? id : en)

const slide = {
  enter: (dir: number) => ({ x: dir > 0 ? 48 : -48, opacity: 0 }),
  center: { x: 0, opacity: 1, transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] } },
  exit: (dir: number) => ({ x: dir > 0 ? -48 : 48, opacity: 0, transition: { duration: 0.18 } }),
}

export default function NewInterviewPage() {
  return (
    <Suspense fallback={<InterviewNewSkeleton />}>
      <NewInterviewForm />
    </Suspense>
  )
}

/** Teks pencarian yang baru dikirim ke server setelah pengguna berhenti mengetik. */
function useDebounced(value: string, delay = 300) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value.trim()), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}

function StepHeading({ title, hint }: { title: string; hint: string }) {
  return (
    <div>
      <h2 className="hand text-3xl leading-tight font-bold text-ink sm:text-4xl">{title}</h2>
      <p className="mt-1 text-sm text-muted">{hint}</p>
    </div>
  )
}

function SearchBox({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <label className="relative block">
      <span className="sr-only">{label}</span>
      <FiSearch aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={label}
        className="h-11 w-full rounded-xl border-2 border-line bg-panel pr-3 pl-10 text-sm text-ink placeholder:text-muted focus:border-ink focus:outline-none"
      />
    </label>
  )
}

/** Satu kartu pilihan. Yang terpilih ditandai tinta dan centang, bukan hanya warna. */
function PickCard({
  selected,
  onClick,
  icon,
  title,
  meta,
}: {
  selected: boolean
  onClick: () => void
  icon: ReactNode
  title: string
  meta: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "group flex w-full min-w-0 items-center gap-3 rounded-xl border-2 p-3.5 text-left transition-[border-color,background-color,transform] active:scale-[0.98]",
        selected ? "border-ink bg-ink text-paper shadow-paper" : "border-line bg-panel text-ink hover:border-ink"
      )}
    >
      <span
        className={cn(
          "grid size-10 shrink-0 place-items-center rounded-lg border-2",
          selected ? "border-yellow bg-yellow text-ink" : "border-line bg-paper text-ink/70 group-hover:border-ink"
        )}
      >
        {selected ? <FiCheck className="size-5" aria-hidden /> : icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-bold">{title}</span>
        <span className={cn("block truncate text-xs", selected ? "text-paper/75" : "text-muted")}>{meta}</span>
      </span>
    </button>
  )
}

function jobTitle(job: JobOptionItem | null | undefined, lang: Lang) {
  return job?.parsedJson?.jobTitle || t(lang, "Lowongan tanpa judul", "Untitled job")
}

function NewInterviewForm() {
  const router = useRouter()
  const params = useSearchParams()
  const queryClient = useQueryClient()
  const { lang } = useI18n()
  const analysisId = params.get("analysisId")

  const [step, setStep] = useState(1)
  const [direction, setDirection] = useState(1)
  const [error, setError] = useState<string | null>(null)

  const [cvId, setCvId] = useState<string | null>(params.get("cvId"))
  const [jobId, setJobId] = useState<string | null>(params.get("jobId"))
  // Item terpilih disimpan utuh supaya judulnya tetap tampil walau pindah halaman.
  const [cv, setCv] = useState<CvOptionItem | null>(null)
  const [job, setJob] = useState<JobOptionItem | null>(null)
  const [persona, setPersona] = useState<InterviewPersona>("NETRAL")
  const [interviewLang, setInterviewLang] = useState<Lang>(lang)

  const [cvPage, setCvPage] = useState(1)
  const [cvSearch, setCvSearch] = useState("")
  const cvQ = useDebounced(cvSearch)
  const [jobPage, setJobPage] = useState(1)
  const [jobSearch, setJobSearch] = useState("")
  const jobQ = useDebounced(jobSearch)

  const cvsQuery = useCvPicker({ page: cvPage, q: cvQ, selected: cvId })
  const jobsQuery = useJobPicker({ page: jobPage, q: jobQ, selected: jobId })
  useClampPage(cvPage, setCvPage, cvsQuery.data?.meta)
  useClampPage(jobPage, setJobPage, jobsQuery.data?.meta)

  // Pencarian baru selalu mulai dari halaman pertama.
  useEffect(() => setCvPage(1), [cvQ])
  useEffect(() => setJobPage(1), [jobQ])

  // Pilihan dari URL (mis. dari halaman analisis): ambil judulnya, atau lepas
  // kalau item itu sudah tidak ada atau bukan milik pengguna ini.
  useEffect(() => {
    if (!cvId || cv?.id === cvId || cvsQuery.isPlaceholderData || !cvsQuery.data) return
    if (cvsQuery.data.selected) setCv(cvsQuery.data.selected)
    else setCvId(null)
  }, [cvId, cv, cvsQuery.data, cvsQuery.isPlaceholderData])
  useEffect(() => {
    if (!jobId || job?.id === jobId || jobsQuery.isPlaceholderData || !jobsQuery.data) return
    if (jobsQuery.data.selected) setJob(jobsQuery.data.selected)
    else setJobId(null)
  }, [jobId, job, jobsQuery.data, jobsQuery.isPlaceholderData])

  const createMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post<{ session: { id: string } }>("/api/interview/sessions", {
        cvId: cvId ?? undefined,
        jobPostingId: jobId ?? undefined,
        analysisId: analysisId ?? undefined,
        persona,
        language: interviewLang,
      })
      return data.session
    },
    onSuccess: (session) => {
      queryClient.invalidateQueries({ queryKey: ["interviews"] })
      queryClient.invalidateQueries({ queryKey: ["interview-quota"] })
      router.push(`/app/interview/${session.id}/live`)
    },
    onError: (err) => setError(errorMessage(err)),
  })

  const goTo = (next: number) => {
    setDirection(next > step ? 1 : -1)
    setStep(next)
  }

  const pickCv = (item: CvOptionItem) => {
    setCvId(item.id)
    setCv(item)
    // Jeda sebentar supaya tanda centangnya sempat terlihat sebelum pindah tahap.
    setTimeout(() => goTo(2), 260)
  }

  const pickJob = (item: JobOptionItem | null) => {
    setJobId(item?.id ?? null)
    setJob(item)
    setTimeout(() => goTo(3), 260)
  }

  const generalArena = t(lang, "Arena umum", "General arena")
  const interviewer = INTERVIEWERS[persona]
  const cvs = cvsQuery.data?.cvs ?? []
  const jobs = jobsQuery.data?.jobs ?? []

  return (
    <div className="mx-auto max-w-3xl space-y-8 p-3.5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => (step > 1 ? goTo(step - 1) : router.push("/app/interview"))}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border-2 border-line bg-panel px-3 text-sm font-bold text-ink hover:border-ink"
        >
          <FiArrowLeft className="size-4" aria-hidden />
          {step > 1 ? t(lang, "Kembali", "Back") : t(lang, "Batal", "Cancel")}
        </button>
        <p className="text-sm font-bold text-muted">
          {t(lang, `Tahap ${step} dari 3`, `Step ${step} of 3`)}
        </p>
      </div>

      <QuestTrack
        lang={lang}
        current={step}
        onJump={goTo}
        stops={[
          { label: "CV", value: cv?.title ?? null },
          { label: t(lang, "Arena", "Arena"), value: step > 2 || job ? (job ? jobTitle(job, lang) : generalArena) : null },
          { label: t(lang, "Pewawancara", "Interviewer"), value: step === 3 ? interviewer.name : null },
        ]}
      />

      <div className="relative min-h-[30rem]">
        <AnimatePresence mode="wait" custom={direction} initial={false}>
          {step === 1 && (
            <motion.section key="cv" custom={direction} variants={slide} initial="enter" animate="center" exit="exit" className="space-y-5">
              <StepHeading
                title={t(lang, "CV mana yang kamu bawa?", "Which CV are you bringing?")}
                hint={t(
                  lang,
                  "Pewawancara akan bertanya berdasarkan isi CV ini.",
                  "The interviewer will ask questions based on this CV."
                )}
              />
              <SearchBox value={cvSearch} onChange={setCvSearch} label={t(lang, "Cari judul CV", "Search CV title")} />

              {cvsQuery.isLoading ? (
                <PickerRowsSkeleton rows={4} />
              ) : cvs.length === 0 ? (
                cvQ ? (
                  <p className="rounded-xl border-2 border-dashed border-line p-6 text-center text-sm text-muted">
                    {t(lang, `Tidak ada CV berjudul “${cvQ}”.`, `No CV titled “${cvQ}”.`)}
                  </p>
                ) : (
                  <EmptyState
                    title={t(lang, "Belum ada CV", "No CV yet")}
                    ctaLabel={t(lang, "Tambah CV", "Add a CV")}
                    ctaHref="/app/cv/new"
                  />
                )
              ) : (
                <div className={cn("grid grid-cols-1 gap-3 sm:grid-cols-2", cvsQuery.isPlaceholderData && "opacity-60")}>
                  {cvs.map((item) => (
                    <PickCard
                      key={item.id}
                      selected={cvId === item.id}
                      onClick={() => pickCv(item)}
                      icon={<FiFileText className="size-5" aria-hidden />}
                      title={item.title}
                      meta={`v${item.version} · ${item.language.toUpperCase()}`}
                    />
                  ))}
                </div>
              )}
              <Pagination
                lang={lang}
                meta={cvsQuery.data?.meta}
                onPageChange={setCvPage}
                disabled={cvsQuery.isFetching}
              />
            </motion.section>
          )}

          {step === 2 && (
            <motion.section key="job" custom={direction} variants={slide} initial="enter" animate="center" exit="exit" className="space-y-5">
              <StepHeading
                title={t(lang, "Mau latihan untuk lowongan apa?", "Which job are you practicing for?")}
                hint={t(
                  lang,
                  "Pertanyaannya disesuaikan dengan syarat lowongan. Pilih arena umum untuk pertanyaan HR biasa.",
                  "Questions follow the job's requirements. Pick the general arena for standard HR questions."
                )}
              />
              <PickCard
                selected={jobId === null}
                onClick={() => pickJob(null)}
                icon={<FiGlobe className="size-5" aria-hidden />}
                title={generalArena}
                meta={t(lang, "Pertanyaan umum rekruter, tanpa lowongan tertentu", "General recruiter questions, no specific job")}
              />
              <SearchBox
                value={jobSearch}
                onChange={setJobSearch}
                label={t(lang, "Cari posisi atau perusahaan", "Search role or company")}
              />
              {jobsQuery.isLoading ? (
                <PickerRowsSkeleton rows={4} />
              ) : jobs.length === 0 ? (
                <p className="rounded-xl border-2 border-dashed border-line p-6 text-center text-sm text-muted">
                  {jobQ
                    ? t(lang, `Tidak ada lowongan yang cocok dengan “${jobQ}”.`, `No job matches “${jobQ}”.`)
                    : t(lang, "Belum ada lowongan tersimpan. Pakai arena umum dulu.", "No saved jobs yet. Use the general arena.")}
                </p>
              ) : (
                <div className={cn("grid grid-cols-1 gap-3 sm:grid-cols-2", jobsQuery.isPlaceholderData && "opacity-60")}>
                  {jobs.map((item) => (
                    <PickCard
                      key={item.id}
                      selected={jobId === item.id}
                      onClick={() => pickJob(item)}
                      icon={<FiBriefcase className="size-5" aria-hidden />}
                      title={jobTitle(item, lang)}
                      meta={item.parsedJson?.company || t(lang, "Perusahaan tidak disebut", "Company not listed")}
                    />
                  ))}
                </div>
              )}
              <Pagination
                lang={lang}
                meta={jobsQuery.data?.meta}
                onPageChange={setJobPage}
                disabled={jobsQuery.isFetching}
              />
            </motion.section>
          )}

          {step === 3 && (
            <motion.section key="boss" custom={direction} variants={slide} initial="enter" animate="center" exit="exit" className="space-y-6">
              <StepHeading
                title={t(lang, "Pilih lawan bicaramu", "Pick your interviewer")}
                hint={t(
                  lang,
                  "Makin banyak bintangnya, makin sulit pertanyaannya. Geser untuk melihat semuanya.",
                  "More stars means harder questions. Swipe to see everyone."
                )}
              />
              <InterviewerCarousel value={persona} onChange={setPersona} lang={lang} />

              <fieldset className="flex flex-wrap items-center justify-center gap-3">
                <legend className="sr-only">{t(lang, "Bahasa interview", "Interview language")}</legend>
                <span className="text-sm font-bold text-muted" aria-hidden>
                  {t(lang, "Bahasa:", "Language:")}
                </span>
                {(["id", "en"] as const).map((code) => (
                  <label
                    key={code}
                    className={cn(
                      "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border-2 px-4 text-sm font-bold transition-colors has-focus-visible:outline-3 has-focus-visible:outline-ink",
                      interviewLang === code ? "border-ink bg-ink text-paper" : "border-line bg-panel text-ink hover:border-ink"
                    )}
                  >
                    <input
                      type="radio"
                      name="interview-lang"
                      value={code}
                      checked={interviewLang === code}
                      onChange={() => setInterviewLang(code)}
                      className="sr-only"
                    />
                    {code === "id" ? "Bahasa Indonesia" : "English"}
                  </label>
                ))}
              </fieldset>
            </motion.section>
          )}
        </AnimatePresence>
      </div>

      {error && (
        <Sticky tone="red" rotate={-0.5} className="py-4 text-center">
          <p className="hand text-2xl font-bold text-red">{error}</p>
        </Sticky>
      )}

      {step === 3 && (
        <div className="flex flex-col items-center gap-4 rounded-2xl border-2 border-ink bg-panel p-5 shadow-paper sm:flex-row sm:justify-between">
          <p className="text-center text-sm leading-relaxed text-ink sm:text-left">
            {t(lang, "Siapkan mikrofon dan tempat yang tenang.", "Get your microphone and a quiet spot ready.")}
            <br />
            <span className="text-muted">
              {t(
                lang,
                `${interviewer.name} akan membuka percakapan begitu kamu masuk.`,
                `${interviewer.name} will open the conversation when you join.`
              )}
            </span>
          </p>
          <Button
            variant="danger"
            size="lg"
            icon={<FiMic />}
            isLoading={createMutation.isPending}
            disabled={!cvId || createMutation.isPending}
            onClick={() => createMutation.mutate()}
            className="w-full shrink-0 sm:w-auto"
          >
            {createMutation.isPending
              ? t(lang, "Menyiapkan ruang…", "Preparing room…")
              : t(lang, `Mulai interview dengan ${interviewer.name}`, `Start with ${interviewer.name}`)}
          </Button>
        </div>
      )}
    </div>
  )
}
