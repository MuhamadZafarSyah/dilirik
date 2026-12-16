"use client"

import { useState } from "react"
import Link from "next/link"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { FiAlertTriangle, FiBriefcase, FiPlus } from "react-icons/fi"
import {
  APPLICATION_STATUSES,
  APPLICATION_STATUS_LABELS,
  type ApplicationStatus,
} from "@dilirik/shared"
import { api, errorMessage } from "@/lib/api"
import { useCvOptions, useJobOptions } from "@/lib/picker-queries"
import { Button } from "@/components/ui/button"
import { useToast } from "@/components/ui/toast"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/modal"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { cn } from "@/lib/utils"

const NO_CV = "none"
const inputCls =
  "w-full rounded-xl border-2 border-line bg-paper px-3.5 py-2.5 text-sm font-semibold text-ink outline-none focus:border-ink"
const triggerCls = "w-full bg-paper border-2 border-line text-sm font-semibold rounded-xl focus:border-ink"

type Source = "new" | "saved"

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-ink block text-xs font-bold">
        {label}
        {hint ? <span className="text-muted ml-1.5 font-medium">{hint}</span> : null}
      </span>
      {children}
    </label>
  )
}

/**
 * Tambah lamaran langsung ke tracker, tanpa analisis. Cocok untuk memindahkan tracker lama:
 * cukup posisi + perusahaan. CV, tanggal, dan catatan opsional (CV bisa dipasang nanti di detail lamaran).
 */
export function AddApplicationModal({
  open,
  onOpenChange,
  lang,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  lang: "id" | "en"
}) {
  const id = lang === "id"
  const { toast } = useToast()
  const qc = useQueryClient()

  const [source, setSource] = useState<Source>("new")
  const [jobTitle, setJobTitle] = useState("")
  const [company, setCompany] = useState("")
  const [sourceUrl, setSourceUrl] = useState("")
  const [savedJobId, setSavedJobId] = useState("")
  const [status, setStatus] = useState<ApplicationStatus>("DISIMPAN")
  const [appliedDate, setAppliedDate] = useState("")
  const [cvId, setCvId] = useState(NO_CV)
  const [notes, setNotes] = useState("")

  const cvsQuery = useCvOptions(open)
  const jobsQuery = useJobOptions(open && source === "saved")
  const cvs = cvsQuery.data ?? []
  const jobs = jobsQuery.data ?? []

  function reset() {
    setJobTitle("")
    setCompany("")
    setSourceUrl("")
    setSavedJobId("")
    setStatus("DISIMPAN")
    setAppliedDate("")
    setCvId(NO_CV)
    setNotes("")
  }

  const createMutation = useMutation({
    mutationFn: async () => {
      const common = {
        status,
        ...(cvId !== NO_CV ? { cvId } : {}),
        ...(notes.trim() ? { notes: notes.trim() } : {}),
        ...(status !== "DISIMPAN" && appliedDate
          ? { appliedAt: new Date(`${appliedDate}T00:00:00`).toISOString() }
          : {}),
      }
      const body =
        source === "saved"
          ? { ...common, jobPostingId: savedJobId }
          : {
              ...common,
              job: { jobTitle: jobTitle.trim(), company: company.trim(), ...(sourceUrl.trim() ? { sourceUrl: sourceUrl.trim() } : {}) },
            }
      return (await api.post<{ application: { id: string } }>("/api/applications", body)).data.application
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["applications"] })
      qc.invalidateQueries({ queryKey: ["jobs"] })
      qc.invalidateQueries({ queryKey: ["dashboard"] })
      toast(id ? "Lamaran ditambahkan ke tracker." : "Application added to the tracker.", "success")
      reset()
      onOpenChange(false)
    },
    onError: (err) => toast(errorMessage(err), "error"),
  })

  const canSubmit =
    source === "saved" ? Boolean(savedJobId) : jobTitle.trim().length >= 2 && company.trim().length >= 1

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92vh] max-w-xl flex-col gap-0 p-6">
        <DialogHeader className="border-line shrink-0 border-b-2 pb-4">
          <DialogTitle className="hand text-2xl">{id ? "Tambah lamaran" : "Add application"}</DialogTitle>
          <p className="text-muted text-xs font-medium">
            {id
              ? "Tanpa analisis. Cukup posisi dan perusahaan, sisanya boleh diisi nanti."
              : "No analysis needed. Position and company are enough, the rest can come later."}
          </p>
        </DialogHeader>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (canSubmit) createMutation.mutate()
          }}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="custom-scrollbar max-h-[62vh] flex-1 space-y-4 overflow-y-auto py-4 pr-1">
            <div role="group" aria-label={id ? "Sumber lowongan" : "Job source"} className="flex gap-1.5">
              {(
                [
                  ["new", id ? "Lowongan baru" : "New job"],
                  ["saved", id ? "Dari lowongan tersimpan" : "From saved jobs"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={source === key}
                  onClick={() => setSource(key)}
                  className={cn(
                    "label cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors",
                    source === key
                      ? "bg-ink text-paper border-ink"
                      : "bg-paper text-muted border-line hover:border-ink/60 hover:text-ink"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            {source === "new" ? (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label={id ? "Posisi" : "Position"}>
                    <input
                      required
                      value={jobTitle}
                      onChange={(e) => setJobTitle(e.target.value)}
                      maxLength={160}
                      placeholder="Frontend Developer"
                      className={inputCls}
                    />
                  </Field>
                  <Field label={id ? "Perusahaan" : "Company"}>
                    <input
                      required
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      maxLength={160}
                      placeholder="PT Contoh Teknologi"
                      className={inputCls}
                    />
                  </Field>
                </div>
                <Field label={id ? "Link lowongan" : "Job link"} hint={id ? "(opsional)" : "(optional)"}>
                  <input
                    type="url"
                    value={sourceUrl}
                    onChange={(e) => setSourceUrl(e.target.value)}
                    placeholder="https://"
                    className={inputCls}
                  />
                </Field>
              </div>
            ) : (
              <Field label={id ? "Lowongan" : "Job"}>
                {jobsQuery.isLoading ? (
                  <div className="bg-line/20 h-11 animate-pulse rounded-xl" />
                ) : jobs.length === 0 ? (
                  <div className="text-muted border-line flex items-center justify-between gap-2 rounded-xl border-2 border-dashed p-3 text-xs font-semibold">
                    <span>{id ? "Belum ada lowongan tersimpan." : "No saved jobs yet."}</span>
                    <Link href="/app/jobs/new" className="text-ink underline">
                      {id ? "Simpan lowongan" : "Save a job"}
                    </Link>
                  </div>
                ) : (
                  <Select value={savedJobId} onValueChange={setSavedJobId}>
                    <SelectTrigger className={triggerCls}>
                      <SelectValue placeholder={id ? "Pilih lowongan" : "Select a job"} />
                    </SelectTrigger>
                    <SelectContent>
                      {jobs.map((j) => (
                        <SelectItem key={j.id} value={j.id}>
                          {j.parsedJson?.jobTitle || (id ? "Lowongan" : "Job")}
                          {j.parsedJson?.company ? ` (${j.parsedJson.company})` : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </Field>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={id ? "Status" : "Status"}>
                <Select value={status} onValueChange={(v) => setStatus(v as ApplicationStatus)}>
                  <SelectTrigger className={triggerCls}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {APPLICATION_STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {APPLICATION_STATUS_LABELS[s][lang]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              {status !== "DISIMPAN" && (
                <Field label={id ? "Tanggal melamar" : "Applied on"} hint={id ? "(opsional)" : "(optional)"}>
                  <input
                    type="date"
                    value={appliedDate}
                    max={new Date().toISOString().slice(0, 10)}
                    onChange={(e) => setAppliedDate(e.target.value)}
                    className={inputCls}
                  />
                </Field>
              )}
            </div>

            <Field label="CV" hint={id ? "(opsional, bisa dipasang nanti)" : "(optional, can be added later)"}>
              {cvsQuery.isLoading ? (
                <div className="bg-line/20 h-11 animate-pulse rounded-xl" />
              ) : (
                <Select value={cvId} onValueChange={setCvId}>
                  <SelectTrigger className={triggerCls}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NO_CV}>{id ? "Tanpa CV" : "No CV"}</SelectItem>
                    {cvs.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.title} (v{c.version})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </Field>

            <Field label={id ? "Catatan" : "Notes"} hint={id ? "(opsional)" : "(optional)"}>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                maxLength={5000}
                placeholder={id ? "Mis. dilamar lewat referral Budi, HR: Sari" : "E.g. referred by Budi, HR: Sari"}
                className={cn(inputCls, "font-medium leading-relaxed")}
              />
            </Field>

            {createMutation.isError && (
              <div className="border-red/40 bg-red/10 text-red flex items-start gap-2 rounded-xl border p-3 text-xs font-bold">
                <FiAlertTriangle className="mt-0.5 shrink-0" aria-hidden="true" />
                {errorMessage(createMutation.error)}
              </div>
            )}
          </div>

          <div className="border-line flex shrink-0 justify-end gap-2 border-t-2 pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {id ? "Batal" : "Cancel"}
            </Button>
            <Button
              type="submit"
              variant="danger"
              icon={source === "new" ? <FiPlus /> : <FiBriefcase />}
              isLoading={createMutation.isPending}
              disabled={!canSubmit || createMutation.isPending}
            >
              {id ? "Tambah ke tracker" : "Add to tracker"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
