import { prisma } from "@dilirik/db"
import {
  CURATED_COMPANIES_SEED,
  collectJobs,
  defaultAggregatorQueries,
  type CompanyOutcome,
  type MergedJob,
} from "@dilirik/jobs"
import {
  DISCOVERY_ATS_FAIL_LIMIT,
  DISCOVERY_INDEX_RETENTION_DAYS,
  DISCOVERY_STALE_DAYS,
} from "@dilirik/shared"

/**
 * Ingestion terjadwal (PRD Cari Lowongan §8.3).
 *
 * Keputusan arsitektur terpenting di fitur ini: pencarian user TIDAK memanggil
 * sumber eksternal. Cron mengisi indeks lokal, pencarian membaca indeks. Kalau
 * dibalik — fan-out live per request — biaya dan latensi naik sebanding jumlah
 * user, dan kuota gratis provider habis dalam hitungan hari.
 *
 * Konsekuensi jujur dari pilihan ini: data bisa tertinggal beberapa jam. Karena
 * itu setiap kartu hasil WAJIB menampilkan "diposting X jam lalu" dan "diindeks
 * X jam lalu" — kesegaran tidak diklaim, tapi ditunjukkan.
 */

const MS_PER_DAY = 86_400_000

export type IngestionOptions = {
  trigger?: "cron" | "manual"
  maxCompanies?: number
  maxAggregatorQueries?: number
  dryRun?: boolean
}

export type IngestionSummary = {
  runId: string | null
  status: "DONE" | "PARTIAL" | "FAILED"
  companiesFetched: number
  rawCount: number
  upsertedCount: number
  newCount: number
  expiredCount: number
  unavailableSources: string[]
  dryRun: boolean
}

/** Sinkronkan seed daftar kurasi. Idempoten — aman dipanggil setiap run. */
export async function ensureCuratedCompanies(): Promise<number> {
  // Satu SELECT lalu hanya menulis yang baru/berubah — bukan upsert per baris seed.
  const existing = await prisma.curatedCompany.findMany({
    select: { atsProvider: true, atsSlug: true, name: true, region: true },
  })
  const keyOf = (c: { atsProvider: string; atsSlug: string }) => `${c.atsProvider}:${c.atsSlug}`
  const byKey = new Map(existing.map((company) => [keyOf(company), company]))

  const missing = CURATED_COMPANIES_SEED.filter((company) => !byKey.has(keyOf(company)))
  const { count: created } = missing.length
    ? await prisma.curatedCompany.createMany({
        data: missing.map(({ name, atsProvider, atsSlug, region }) => ({
          name,
          atsProvider,
          atsSlug,
          region,
        })),
        skipDuplicates: true,
      })
    : { count: 0 }

  for (const company of CURATED_COMPANIES_SEED) {
    const row = byKey.get(keyOf(company))
    if (!row || (row.name === company.name && row.region === company.region)) continue
    await prisma.curatedCompany.update({
      where: {
        atsProvider_atsSlug: { atsProvider: company.atsProvider, atsSlug: company.atsSlug },
      },
      data: { name: company.name, region: company.region },
    })
  }
  return created
}

function expiryFor(job: MergedJob): Date {
  const base = job.validThrough ? new Date(job.validThrough) : null
  if (base && !Number.isNaN(base.getTime())) return base
  return new Date(Date.now() + DISCOVERY_INDEX_RETENTION_DAYS * MS_PER_DAY)
}

function isLikelyStale(postedAt: string | null | undefined): boolean {
  if (!postedAt) return false
  const posted = new Date(postedAt).getTime()
  if (Number.isNaN(posted)) return false
  return Date.now() - posted > DISCOVERY_STALE_DAYS * MS_PER_DAY
}

function toJobRow(job: MergedJob) {
  const postedAt = job.postedAt ? new Date(job.postedAt) : null
  return {
    title: job.title,
    titleNorm: job.titleNorm,
    company: job.company,
    companyNorm: job.companyNorm,
    location: job.location ?? null,
    locationNorm: job.locationNorm ?? null,
    city: job.city ?? null,
    remoteType: job.remoteType ?? null,
    descriptionSnippet: job.descriptionSnippet,
    skillTermsJson: job.skillTerms,
    salaryMin: job.salaryMin ?? null,
    salaryMax: job.salaryMax ?? null,
    currency: job.currency ?? null,
    salaryPeriod: job.salaryPeriod ?? null,
    sourcesJson: job.sources,
    primarySource: job.primarySource,
    applyUrl: job.applyUrl,
    sourceUrl: job.sourceUrl,
    postedAt: postedAt && !Number.isNaN(postedAt.getTime()) ? postedAt : null,
    validThrough: job.validThrough ? new Date(job.validThrough) : null,
    lastSeenAt: new Date(),
    expiresAt: expiryFor(job),
    isLikelyStale: isLikelyStale(job.postedAt),
  }
}

const UPSERT_BATCH = 100
/** Kecil supaya tidak menghabiskan connection pool Neon. */
const UPSERT_CONCURRENCY = 5

async function upsertJobs(jobs: MergedJob[]): Promise<{ upserted: number; created: number }> {
  // Fingerprint ganda yang ditulis paralel akan bertabrakan di unique index.
  const unique = [...new Map(jobs.map((job) => [job.fingerprint, job])).values()]
  let created = 0

  for (let start = 0; start < unique.length; start += UPSERT_BATCH) {
    const batch = unique.slice(start, start + UPSERT_BATCH)
    // Satu SELECT per batch (bukan per lowongan) untuk menghitung baris baru.
    const existing = await prisma.discoveredJob.findMany({
      where: { fingerprint: { in: batch.map((job) => job.fingerprint) } },
      select: { fingerprint: true },
    })
    created += batch.length - existing.length

    for (let i = 0; i < batch.length; i += UPSERT_CONCURRENCY) {
      await Promise.all(
        batch.slice(i, i + UPSERT_CONCURRENCY).map((job) => {
          const data = toJobRow(job)
          return prisma.discoveredJob.upsert({
            where: { fingerprint: job.fingerprint },
            create: { fingerprint: job.fingerprint, ...data },
            update: data,
            select: { id: true },
          })
        }),
      )
    }
  }

  return { upserted: unique.length, created }
}

/**
 * failCount naik saat board perusahaan gagal ditarik dan nol lagi begitu berhasil.
 * Slug yang mati permanen (perusahaan pindah ATS, board ditutup) akhirnya
 * menonaktifkan dirinya sendiri — daftar kurasi tidak perlu dirawat manual
 * untuk tetap sehat.
 */
async function recordCompanyOutcomes(outcomes: CompanyOutcome[]): Promise<void> {
  for (const outcome of outcomes) {
    const where = {
      atsProvider_atsSlug: {
        atsProvider: outcome.company.atsProvider,
        atsSlug: outcome.company.atsSlug,
      },
    }

    if (outcome.ok) {
      await prisma.curatedCompany.update({
        where,
        data: {
          failCount: 0,
          lastErrorMsg: null,
          lastFetchedAt: new Date(),
          lastJobCount: outcome.jobCount,
        },
      })
      continue
    }

    const company = await prisma.curatedCompany.update({
      where,
      data: {
        failCount: { increment: 1 },
        lastErrorMsg: outcome.errorMsg?.slice(0, 500) ?? "gagal tanpa pesan",
        lastFetchedAt: new Date(),
      },
      select: { id: true, failCount: true },
    })

    if (company.failCount >= DISCOVERY_ATS_FAIL_LIMIT) {
      await prisma.curatedCompany.update({
        where: { id: company.id },
        data: { isActive: false },
      })
    }
  }
}

export async function runIngestion(options: IngestionOptions = {}): Promise<IngestionSummary> {
  const trigger = options.trigger ?? "cron"
  const dryRun = options.dryRun ?? false

  await ensureCuratedCompanies()

  const companies = await prisma.curatedCompany.findMany({
    where: { isActive: true },
    orderBy: { lastFetchedAt: "asc" },
    take: options.maxCompanies ?? 400,
    select: { name: true, atsProvider: true, atsSlug: true },
  })

  const run = dryRun
    ? null
    : await prisma.ingestionRun.create({
        data: { status: "RUNNING", trigger },
        select: { id: true },
      })

  try {
    const collected = await collectJobs({
      companies,
      aggregatorQueries: defaultAggregatorQueries(),
      maxAggregatorQueries: options.maxAggregatorQueries,
    })

    if (dryRun) {
      return {
        runId: null,
        status: "DONE",
        companiesFetched: companies.length,
        rawCount: collected.rawCount,
        upsertedCount: 0,
        newCount: 0,
        expiredCount: 0,
        unavailableSources: collected.unavailableSources,
        dryRun: true,
      }
    }

    const { upserted, created } = await upsertJobs(collected.jobs)
    await recordCompanyOutcomes(collected.companyOutcomes)

    // Purge baris kedaluwarsa: indeks tidak boleh tumbuh tanpa batas, dan
    // lowongan basi lebih berbahaya daripada indeks yang lebih kecil.
    const purged = await prisma.discoveredJob.deleteMany({
      where: { expiresAt: { lt: new Date() } },
    })

    const hasProblem = collected.providerRuns.some((providerRun) => providerRun.status === "ERROR")
    const status = hasProblem ? "PARTIAL" : "DONE"

    await prisma.ingestionRun.update({
      where: { id: run!.id },
      data: {
        status,
        providerStatsJson: collected.providerRuns.map((providerRun) => ({
          providerId: providerRun.providerId,
          status: providerRun.status,
          calls: providerRun.calls,
          errorMsg: providerRun.errorMsg ?? null,
        })),
        companiesFetched: companies.length,
        rawCount: collected.rawCount,
        upsertedCount: upserted,
        newCount: created,
        expiredCount: purged.count,
        finishedAt: new Date(),
      },
    })

    return {
      runId: run!.id,
      status,
      companiesFetched: companies.length,
      rawCount: collected.rawCount,
      upsertedCount: upserted,
      newCount: created,
      expiredCount: purged.count,
      unavailableSources: collected.unavailableSources,
      dryRun: false,
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    if (run) {
      await prisma.ingestionRun.update({
        where: { id: run.id },
        data: { status: "FAILED", errorMsg: message.slice(0, 1000), finishedAt: new Date() },
      })
    }
    throw error
  }
}

/** Umur indeks dalam jam — dipakai untuk transparansi kesegaran data di UI. */
export async function getIndexAgeHours(): Promise<number | null> {
  const latest = await prisma.discoveredJob.findFirst({
    orderBy: { indexedAt: "desc" },
    select: { indexedAt: true },
  })
  if (!latest) return null
  return Math.max(0, Math.round((Date.now() - latest.indexedAt.getTime()) / 3_600_000))
}
