/**
 * Data CONTOH untuk landing. Orang, kedai, dan lowongannya fiktif, dan di
 * halaman selalu diberi keterangan "contoh". Skornya tidak dikarang: dihitung
 * `sampleScore` dengan bobot yang sama seperti mesin analisis.
 */

export type Requirement = {
  id: string
  label: string
  kind: "must" | "nice"
  /** match = ada di CV, hidden = ada faktanya tapi tak terlihat, missing = belum ada. */
  status: "match" | "hidden" | "missing"
}

export const sampleJobTitle = "Content Marketing Specialist"

export const sampleRequirements: readonly Requirement[] = [
  { id: "medsos", label: "Mengelola media sosial", kind: "must", status: "match" },
  { id: "konten", label: "Menulis konten", kind: "must", status: "match" },
  { id: "analisis", label: "Analisis performa konten", kind: "must", status: "hidden" },
  { id: "seo", label: "SEO", kind: "must", status: "missing" },
  { id: "desain", label: "Desain grafis", kind: "nice", status: "match" },
]

export const sampleRewrite = {
  before: "Membuat laporan bulanan dari Meta Business Suite.",
  after: "Menganalisis performa konten Instagram dan TikTok lewat Meta Business Suite, lalu melaporkannya tiap bulan.",
}

export const sampleRejected = "Meningkatkan engagement 40% dalam tiga bulan."

/** Cermin MUST_WEIGHT dan NICE_WEIGHT di packages/ai/src/scoring/ruleBased.ts. */
export const REQUIREMENT_WEIGHT = { must: 3, nice: 1 } as const

/** Poin, total, dan skor 0-100 untuk kumpulan syarat yang ditemukan di CV. */
export function sampleScore(foundIds: ReadonlySet<string>) {
  let gained = 0
  let total = 0
  for (const item of sampleRequirements) {
    const weight = REQUIREMENT_WEIGHT[item.kind]
    total += weight
    if (foundIds.has(item.id)) gained += weight
  }
  return { gained, total, score: Math.round((gained / total) * 100) }
}

const matchedIds = sampleRequirements.filter((r) => r.status === "match").map((r) => r.id)

export const scoreBefore = sampleScore(new Set(matchedIds)).score
export const scoreAfter = sampleScore(new Set([...matchedIds, "analisis"])).score
