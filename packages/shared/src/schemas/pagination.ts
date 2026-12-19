import { z } from "zod"
import { COVER_LETTER_TEMPLATES } from "../constants"

export const DEFAULT_PAGE_SIZE = 12
export const MAX_PAGE_SIZE = 50
/** Batas baris untuk dropdown pemilih CV/lowongan — cukup untuk dipilih, tetap terbatas. */
export const PICKER_LIMIT = 100

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
})

export const sessionListQuerySchema = paginationQuerySchema.extend({
  status: z.enum(["DRAFT", "COMPLETED"]).optional(),
})

export const coverLetterListQuerySchema = paginationQuerySchema.extend({
  q: z.string().trim().max(100).optional(),
  template: z.enum(COVER_LETTER_TEMPLATES).optional(),
  language: z.enum(["id", "en"]).optional(),
})

/**
 * Pemilih bertahap (mis. persiapan interview): satu halaman kecil, pencarian
 * judul, dan `selected` supaya item yang sudah dipilih (dari URL atau halaman
 * lain) tetap bisa ditampilkan tanpa mengambil seluruh daftar.
 */
export const PICKER_PAGE_SIZE = 6
export const pickerQuerySchema = paginationQuerySchema.extend({
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(PICKER_PAGE_SIZE),
  q: z.string().trim().max(100).optional(),
  selected: z.string().trim().min(1).max(64).optional(),
})

export type PickerQuery = z.infer<typeof pickerQuerySchema>
export type PaginationQuery = z.infer<typeof paginationQuerySchema>
export type SessionListQuery = z.infer<typeof sessionListQuerySchema>
export type CoverLetterListQuery = z.infer<typeof coverLetterListQuerySchema>

export type PageMeta = {
  page: number
  limit: number
  total: number
  totalPages: number
}
