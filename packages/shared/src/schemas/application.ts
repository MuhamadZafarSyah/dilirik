import { z } from "zod"
import { APPLICATION_STATUSES } from "../constants"

/** Data lowongan yang diketik manual (tanpa teks deskripsi penuh), mis. saat mengimpor tracker lama. */
export const manualJobSchema = z.object({
  jobTitle: z.string().trim().min(2, "Posisi wajib diisi").max(160),
  company: z.string().trim().min(1, "Perusahaan wajib diisi").max(160),
  sourceUrl: z.string().trim().url("Link tidak valid").optional().or(z.literal("")),
})

/**
 * Lamaran bisa dibuat dari lowongan yang sudah tersimpan (`jobPostingId`) ATAU data lowongan manual (`job`).
 * CV opsional: bisa dipasang nanti dari halaman detail lamaran.
 */
export const createApplicationSchema = z
  .object({
    cvId: z.string().min(1).optional(),
    jobPostingId: z.string().min(1).optional(),
    job: manualJobSchema.optional(),
    analysisId: z.string().optional(),
    status: z.enum(APPLICATION_STATUSES).optional(),
    notes: z.string().max(5000).optional(),
    appliedAt: z.string().datetime().optional(),
  })
  .refine((v) => Boolean(v.jobPostingId) !== Boolean(v.job), {
    message: "Pilih lowongan tersimpan atau isi data lowongan baru",
    path: ["jobPostingId"],
  })

export const updateApplicationSchema = z.object({
  status: z.enum(APPLICATION_STATUSES).optional(),
  notes: z.string().max(5000).nullable().optional(),
  appliedAt: z.string().datetime().nullable().optional(),
  /** null = lepas CV dari lamaran */
  cvId: z.string().min(1).nullable().optional(),
})

export type ManualJobInput = z.infer<typeof manualJobSchema>
export type CreateApplicationInput = z.infer<typeof createApplicationSchema>
export type UpdateApplicationInput = z.infer<typeof updateApplicationSchema>
