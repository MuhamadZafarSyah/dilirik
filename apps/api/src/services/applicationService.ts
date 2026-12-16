import { prisma, type Application } from "@dilirik/db"
import type { ApplicationStatus, CreateApplicationInput, UpdateApplicationInput } from "@dilirik/shared"
import { notFound } from "../middleware/errorHandler"
import { assertOwnedCv } from "./cvService"
import { assertOwnedJob } from "./jobService"

/** Lowongan manual: tidak memanggil LLM, jadi tidak memakai kuota. Hanya menyimpan judul, perusahaan, dan link. */
async function createManualJob(userId: string, job: NonNullable<CreateApplicationInput["job"]>) {
  const created = await prisma.jobPosting.create({
    data: {
      userId,
      sourceUrl: job.sourceUrl || null,
      rawText: `${job.jobTitle}\n${job.company}`,
      parsedJson: {
        jobTitle: job.jobTitle,
        company: job.company,
        level: null,
        mustHaveSkills: [],
        niceToHaveSkills: [],
        requirements: [],
        keywords: [],
      },
    },
    select: { id: true },
  })
  return created.id
}

/**
 * Buat lamaran. CV opsional. Sumber lowongan: `jobPostingId` (sudah tersimpan) atau `job` (manual).
 * Membawa matchScore dari analisis bila ada.
 */
export async function createApplication(
  args: CreateApplicationInput & { userId: string },
): Promise<Application> {
  const { userId } = args

  await Promise.all([
    args.cvId ? assertOwnedCv(userId, args.cvId) : null,
    args.jobPostingId ? assertOwnedJob(userId, args.jobPostingId) : null,
  ])

  const jobPostingId = args.jobPostingId ?? (await createManualJob(userId, args.job!))

  let matchScore: number | null = null
  if (args.analysisId) {
    const analysis = await prisma.analysis.findFirst({
      where: { id: args.analysisId, userId },
      select: { matchScore: true },
    })
    matchScore = analysis?.matchScore ?? null
  }

  const status = args.status ?? "DISIMPAN"
  const application = await prisma.application.create({
    data: {
      userId,
      cvId: args.cvId ?? null,
      jobPostingId,
      matchScore,
      status,
      notes: args.notes ?? null,
      // Lamaran yang sudah berstatus DILAMAR ke atas dan tanpa tanggal: pakai tanggal yang diisi user, atau kosong
      appliedAt: args.appliedAt ? new Date(args.appliedAt) : null,
    },
  })

  if (args.analysisId) {
    await prisma.analysis.updateMany({
      where: { id: args.analysisId, userId },
      data: { applicationId: application.id },
    })
  }
  return application
}

export async function listApplications(userId: string, status?: ApplicationStatus) {
  return prisma.application.findMany({
    where: { userId, ...(status ? { status } : {}) },
    orderBy: { updatedAt: "desc" },
    include: {
      cv: { select: { id: true, title: true, version: true } },
      jobPosting: { select: { id: true, parsedJson: true, sourceUrl: true } },
    },
  })
}

export async function getApplication(userId: string, id: string) {
  const application = await prisma.application.findFirst({
    where: { id, userId },
    include: {
      cv: { select: { id: true, title: true, version: true } },
      jobPosting: { select: { id: true, parsedJson: true, rawText: true, sourceUrl: true } },
      analyses: { orderBy: { createdAt: "desc" } },
    },
  })
  if (!application) throw notFound("Lamaran")
  return application
}

async function assertOwnedApplication(userId: string, id: string) {
  const found = await prisma.application.findFirst({ where: { id, userId }, select: { id: true } })
  if (!found) throw notFound("Lamaran")
}

export async function updateApplication(
  userId: string,
  id: string,
  input: UpdateApplicationInput,
) {
  await assertOwnedApplication(userId, id)
  if (input.cvId) await assertOwnedCv(userId, input.cvId)
  return prisma.application.update({
    where: { id },
    data: {
      ...(input.status ? { status: input.status } : {}),
      ...(input.notes !== undefined ? { notes: input.notes } : {}),
      ...(input.appliedAt !== undefined
        ? { appliedAt: input.appliedAt ? new Date(input.appliedAt) : null }
        : {}),
      ...(input.cvId !== undefined ? { cvId: input.cvId } : {}),
    },
  })
}

export async function deleteApplication(userId: string, id: string) {
  await assertOwnedApplication(userId, id)
  await prisma.application.delete({ where: { id } })
}
