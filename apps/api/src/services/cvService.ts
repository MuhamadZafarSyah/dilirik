import { prisma } from "@dilirik/db"
import { parseCv } from "@dilirik/ai"
import {
  cvStructuredSchema,
  PICKER_LIMIT,
  type CvStructured,
  type PaginationQuery,
  type PickerQuery,
} from "@dilirik/shared"
import { notFound } from "../middleware/errorHandler"
import { pageMeta, toSkipTake } from "../lib/pagination"
import { detectLanguage } from "./detectLanguage"

/** Buat CV baru dari teks (paste ATAU hasil ekstraksi upload). */
export async function createCv(args: {
  userId: string
  title: string
  rawText: string
  fileKey?: string | null
}) {
  const language = detectLanguage(args.rawText)
  const structured = await parseCv(args.rawText)
  return prisma.cv.create({
    data: {
      userId: args.userId,
      title: args.title,
      rawText: args.rawText,
      language,
      structuredJson: structured,
      fileKey: args.fileKey ?? null,
      version: 1,
    },
  })
}

const cvListSelect = {
  id: true, title: true, language: true, version: true, parentCvId: true,
  createdAt: true, updatedAt: true,
} as const

/**
 * Satu halaman = N master CV; versi revisinya ikut dibawa utuh supaya kartu di
 * halaman list tidak pernah terpotong di batas halaman. Hasilnya tetap daftar
 * datar (root diikuti versinya). `meta.total` menghitung master CV saja.
 */
export async function listCvs(userId: string, query: PaginationQuery) {
  // Versi yang induknya sudah dihapus punya parentCvId null (SetNull) → jadi root.
  const where = { userId, parentCvId: null }
  const [roots, total] = await Promise.all([
    prisma.cv.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      ...toSkipTake(query),
      select: {
        ...cvListSelect,
        children: { where: { userId }, orderBy: { createdAt: "desc" }, select: cvListSelect },
      },
    }),
    prisma.cv.count({ where }),
  ])
  return {
    cvs: roots.flatMap(({ children, ...root }) => [root, ...children]),
    meta: pageMeta(query, total),
  }
}

/** Daftar ringan untuk dropdown pemilih CV. */
export async function listCvOptions(userId: string) {
  return prisma.cv.findMany({
    where: { userId },
    orderBy: [{ createdAt: "desc" }],
    take: PICKER_LIMIT,
    select: cvListSelect,
  })
}

/** Pemilih CV per halaman, dengan pencarian judul dan item terpilih. */
export async function pickCvs(userId: string, query: PickerQuery) {
  const where = {
    userId,
    ...(query.q ? { title: { contains: query.q, mode: "insensitive" as const } } : {}),
  }
  const [cvs, total, selected] = await Promise.all([
    prisma.cv.findMany({ where, orderBy: [{ createdAt: "desc" }], ...toSkipTake(query), select: cvListSelect }),
    prisma.cv.count({ where }),
    query.selected
      ? prisma.cv.findFirst({ where: { id: query.selected, userId }, select: cvListSelect })
      : null,
  ])
  return { cvs, meta: pageMeta(query, total), selected }
}

/** Versi lain dalam satu keluarga CV (tanpa CV yang sedang dibuka). */
export async function listCvVersions(userId: string, cvId: string) {
  const cv = await prisma.cv.findFirst({
    where: { id: cvId, userId },
    select: { id: true, parentCvId: true },
  })
  if (!cv) throw notFound("CV")
  const rootId = cv.parentCvId ?? cv.id
  return prisma.cv.findMany({
    where: { userId, OR: [{ id: rootId }, { parentCvId: rootId }], NOT: { id: cv.id } },
    orderBy: { createdAt: "desc" },
    take: PICKER_LIMIT,
    select: { id: true, version: true },
  })
}

/** Cek kepemilikan tanpa menarik rawText/structuredJson. */
export async function assertOwnedCv(userId: string, cvId: string) {
  const found = await prisma.cv.findFirst({ where: { id: cvId, userId }, select: { id: true } })
  if (!found) throw notFound("CV")
}

/** Metadata file desain — cukup untuk download/preview. */
export async function getCvFileInfo(userId: string, cvId: string) {
  const cv = await prisma.cv.findFirst({
    where: { id: cvId, userId },
    select: { id: true, title: true, version: true, fileKey: true },
  })
  if (!cv) throw notFound("CV")
  return cv
}

export async function getCv(userId: string, cvId: string) {
  const cv = await prisma.cv.findFirst({ where: { id: cvId, userId } })
  if (!cv) throw notFound("CV")
  return cv
}

export async function updateCvTitle(userId: string, cvId: string, title: string) {
  await assertOwnedCv(userId, cvId)
  return prisma.cv.update({ where: { id: cvId }, data: { title } })
}

/** Set fileKey (file desain asli hasil revisi DOCX native) pada sebuah versi CV. */
export async function setCvFileKey(userId: string, cvId: string, fileKey: string) {
  await assertOwnedCv(userId, cvId)
  return prisma.cv.update({ where: { id: cvId }, data: { fileKey } })
}

/** Hapus manual (PRD §12 Privasi) — versi lain TIDAK ikut terhapus (SetNull). */
export async function deleteCv(userId: string, cvId: string) {
  await assertOwnedCv(userId, cvId)
  await prisma.cv.delete({ where: { id: cvId } })
}

/**
 * Buat VERSI BARU dari CV (Flow C — terapkan saran).
 * Versi lama tidak disentuh sama sekali → bisa di-compare.
 */
export async function createCvVersion(args: {
  userId: string
  sourceCvId: string
  newRawText: string
  structured?: CvStructured
}) {
  const source = await getCv(args.userId, args.sourceCvId)
  const rootId = source.parentCvId ?? source.id
  const latest = await prisma.cv.aggregate({
    where: { userId: args.userId, OR: [{ id: rootId }, { parentCvId: rootId }] },
    _max: { version: true },
  })
  const structured = args.structured ?? (await parseCv(args.newRawText))
  return prisma.cv.create({
    data: {
      userId: args.userId,
      title: source.title,
      rawText: args.newRawText,
      language: detectLanguage(args.newRawText),
      structuredJson: cvStructuredSchema.parse(structured),
      parentCvId: rootId,
      version: (latest._max.version ?? source.version) + 1,
    },
  })
}

/** Ambil 2 versi untuk halaman compare (before/after). */
export async function compareCvVersions(userId: string, cvIdA: string, cvIdB: string) {
  const [a, b] = await Promise.all([getCv(userId, cvIdA), getCv(userId, cvIdB)])
  return { before: a.version <= b.version ? a : b, after: a.version <= b.version ? b : a }
}
