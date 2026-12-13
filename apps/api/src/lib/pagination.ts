import type { PageMeta, PaginationQuery } from "@dilirik/shared"

export function toSkipTake({ page, limit }: PaginationQuery) {
  return { skip: (page - 1) * limit, take: limit }
}

export function pageMeta({ page, limit }: PaginationQuery, total: number): PageMeta {
  return { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) }
}
