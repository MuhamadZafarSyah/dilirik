import { prisma } from "@dilirik/db"
import { parseJob } from "@dilirik/ai"
import { PICKER_LIMIT, type PaginationQuery } from "@dilirik/shared"
import { notFound } from "../middleware/errorHandler"
import { pageMeta, toSkipTake } from "../lib/pagination"

export async function createJob(args: { userId: string; rawText: string; sourceUrl?: string }) {
  const parsed = await parseJob(args.rawText)
  return prisma.jobPosting.create({
    data: {
      userId: args.userId,
      rawText: args.rawText,
      sourceUrl: args.sourceUrl ?? null,
      parsedJson: parsed,
    },
  })
}

export async function listJobs(userId: string, query: PaginationQuery) {
  const where = { userId }
  const [jobs, total] = await Promise.all([
    prisma.jobPosting.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      ...toSkipTake(query),
      select: { id: true, parsedJson: true, sourceUrl: true, createdAt: true },
    }),
    prisma.jobPosting.count({ where }),
  ])
  return { jobs, meta: pageMeta(query, total) }
}

/** Daftar ringan untuk dropdown: hanya judul & perusahaan yang dikirim ke client. */
export async function listJobOptions(userId: string) {
  const jobs = await prisma.jobPosting.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: PICKER_LIMIT,
    select: { id: true, parsedJson: true, createdAt: true },
  })
  return jobs.map(({ parsedJson, ...job }) => {
    const parsed = (parsedJson ?? {}) as { jobTitle?: string; company?: string | null }
    return { ...job, parsedJson: { jobTitle: parsed.jobTitle, company: parsed.company } }
  })
}

/** Cek kepemilikan tanpa menarik rawText/parsedJson. */
export async function assertOwnedJob(userId: string, jobId: string) {
  const found = await prisma.jobPosting.findFirst({
    where: { id: jobId, userId },
    select: { id: true },
  })
  if (!found) throw notFound("Lowongan")
}

export async function getJob(userId: string, jobId: string) {
  const job = await prisma.jobPosting.findFirst({ where: { id: jobId, userId } })
  if (!job) throw notFound("Lowongan")
  return job
}

export async function deleteJob(userId: string, jobId: string) {
  await assertOwnedJob(userId, jobId)
  await prisma.jobPosting.delete({ where: { id: jobId } })
}
