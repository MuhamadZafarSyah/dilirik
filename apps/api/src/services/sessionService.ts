import { prisma, type AnalysisSession } from "@dilirik/db"
import type { SessionListQuery, UpdateSessionInput } from "@dilirik/shared"
import { notFound } from "../middleware/errorHandler"
import { pageMeta, toSkipTake } from "../lib/pagination"
import { assertOwnedCv } from "./cvService"
import { assertOwnedJob } from "./jobService"

/**
 * Sesi analisis 1-alur (wizard): pilih/upload CV → lowongan → hasil → revisi → selesai.
 * Sesi yang ditinggalkan tetap DRAFT dan bisa dilanjutkan kapan saja.
 * Referensi entitas disimpan sebagai id longgar (tanpa FK) supaya draft tetap
 * hidup meskipun CV/lowongan-nya dihapus — hydrate mengembalikan null bila hilang.
 */

/**
 * Lengkapi banyak sesi sekaligus dengan 2 query (`id in [...]`), bukan 3 query
 * per sesi — sebelumnya list 30 sesi bisa memicu ±90 query (N+1).
 */
async function hydrateMany(userId: string, sessions: AnalysisSession[]) {
  const unique = (ids: Array<string | null>) => [...new Set(ids.filter((id): id is string => !!id))]
  const cvIds = unique(sessions.flatMap((s) => [s.cvId, s.revisedCvId]))
  const jobIds = unique(sessions.map((s) => s.jobPostingId))

  const [cvs, jobs] = await Promise.all([
    cvIds.length
      ? prisma.cv.findMany({
          where: { id: { in: cvIds }, userId },
          select: { id: true, title: true, version: true, language: true },
        })
      : [],
    jobIds.length
      ? prisma.jobPosting.findMany({
          where: { id: { in: jobIds }, userId },
          select: { id: true, parsedJson: true },
        })
      : [],
  ])
  const cvById = new Map(cvs.map((cv) => [cv.id, cv] as const))
  const jobById = new Map(jobs.map((job) => [job.id, job] as const))

  return sessions.map((session) => ({
    ...session,
    cv: cvById.get(session.cvId ?? "") ?? null,
    job: jobById.get(session.jobPostingId ?? "") ?? null,
    revisedCv: cvById.get(session.revisedCvId ?? "") ?? null,
  }))
}

async function hydrate(userId: string, session: AnalysisSession) {
  const [hydrated] = await hydrateMany(userId, [session])
  return hydrated!
}

export async function createSession(userId: string) {
  const session = await prisma.analysisSession.create({ data: { userId } })
  return hydrate(userId, session)
}

export async function listSessions(userId: string, query: SessionListQuery) {
  const where = { userId, ...(query.status ? { status: query.status } : {}) }
  const [sessions, total] = await Promise.all([
    prisma.analysisSession.findMany({
      where,
      orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
      ...toSkipTake(query),
    }),
    prisma.analysisSession.count({ where }),
  ])
  return { sessions: await hydrateMany(userId, sessions), meta: pageMeta(query, total) }
}

export async function getSession(userId: string, id: string) {
  const session = await prisma.analysisSession.findFirst({ where: { id, userId } })
  if (!session) throw notFound("Sesi")
  return hydrate(userId, session)
}

async function assertOwnedAnalysis(userId: string, id: string) {
  const found = await prisma.analysis.findFirst({ where: { id, userId }, select: { id: true } })
  if (!found) throw notFound("Analisis")
}

async function assertOwnedApplication(userId: string, id: string) {
  const found = await prisma.application.findFirst({ where: { id, userId }, select: { id: true } })
  if (!found) throw notFound("Lamaran")
}

export async function updateSession(userId: string, id: string, input: UpdateSessionInput) {
  const existing = await prisma.analysisSession.findFirst({ where: { id, userId }, select: { id: true } })
  if (!existing) throw notFound("Sesi")

  // Ownership check semua referensi yang dikirim (anti-IDOR)
  await Promise.all([
    input.cvId ? assertOwnedCv(userId, input.cvId) : null,
    input.revisedCvId ? assertOwnedCv(userId, input.revisedCvId) : null,
    input.jobPostingId ? assertOwnedJob(userId, input.jobPostingId) : null,
    input.analysisId ? assertOwnedAnalysis(userId, input.analysisId) : null,
    input.applicationId ? assertOwnedApplication(userId, input.applicationId) : null,
  ])

  const session = await prisma.analysisSession.update({
    where: { id },
    data: {
      ...(input.step !== undefined ? { step: input.step } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.cvId !== undefined ? { cvId: input.cvId } : {}),
      ...(input.jobPostingId !== undefined ? { jobPostingId: input.jobPostingId } : {}),
      ...(input.analysisId !== undefined ? { analysisId: input.analysisId } : {}),
      ...(input.revisedCvId !== undefined ? { revisedCvId: input.revisedCvId } : {}),
      ...(input.applicationId !== undefined ? { applicationId: input.applicationId } : {}),
    },
  })
  return hydrate(userId, session)
}

export async function deleteSession(userId: string, id: string) {
  const existing = await prisma.analysisSession.findFirst({ where: { id, userId }, select: { id: true } })
  if (!existing) throw notFound("Sesi")
  await prisma.analysisSession.delete({ where: { id } })
}
