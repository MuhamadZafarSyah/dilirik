import type { CvStructured, Gap, JobParsed, SessionStep, Suggestion } from "@dilirik/shared"
import type { IconType } from "react-icons"
import { FiCrosshair, FiEdit3, FiTrendingUp } from "react-icons/fi"

export type SessionDetail = {
  id: string
  step: SessionStep
  status: "DRAFT" | "COMPLETED"
  cvId: string | null
  jobPostingId: string | null
  analysisId: string | null
  revisedCvId: string | null
  applicationId: string | null
  cv: { id: string; title: string; version: number; language: string } | null
  job: { id: string; parsedJson: JobParsed } | null
  revisedCv: { id: string; title: string; version: number; language: string } | null
}

export type Patch = (input: Record<string, unknown>) => Promise<void>
export type CvFull = {
  id: string
  title: string
  version: number
  language: string
  rawText: string
  structuredJson: CvStructured
  fileKey: string | null
}
export type AnalysisDetail = {
  id: string
  matchScore: number
  gapsJson: Gap[]
  suggestionsJson: { suggestions: Suggestion[]; careerNote?: string; mode?: string }
  language: string
}

export const FIXABILITY_LABELS: Record<string, string> = {
  fixable_by_editing: "bisa dijawab revisi teks",
  requires_experience: "butuh pengalaman nyata",
  fit_constraint: "faktor kecocokan",
}

/** Ikon pendamping label di atas: pena = bisa ditulis ulang, grafik naik = perlu pengalaman, sasaran = soal kecocokan. */
export const FIXABILITY_ICONS: Record<string, IconType> = {
  fixable_by_editing: FiEdit3,
  requires_experience: FiTrendingUp,
  fit_constraint: FiCrosshair,
}

export function squash(text: string) {
  return text.replace(/\s+/g, " ").trim()
}

export function escapeRegExp(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

export function applySuggestionToText(text: string, s: Suggestion): { text: string; applied: boolean } {
  if (!s.before || !s.after) return { text, applied: false }
  if (text.includes(s.before)) return { text: text.replace(s.before, s.after), applied: true }
  try {
    const pattern = s.before.trim().split(/\s+/).map(escapeRegExp).join("\\s+")
    const re = new RegExp(pattern)
    if (re.test(text)) return { text: text.replace(re, s.after), applied: true }
  } catch {
    // Ignore invalid regex pattern error
  }
  return { text, applied: false }
}
