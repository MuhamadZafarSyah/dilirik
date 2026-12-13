"use client"

import { useEffect } from "react"
import { FiChevronLeft, FiChevronRight } from "react-icons/fi"
import type { PageMeta } from "@dilirik/shared"
import { Button } from "@/components/ui/button"

/** Mundurkan halaman bila item terakhir di halaman paling belakang dihapus. */
export function useClampPage(page: number, setPage: (page: number) => void, meta?: PageMeta) {
  useEffect(() => {
    if (meta && page > meta.totalPages) setPage(meta.totalPages)
  }, [page, setPage, meta])
}

export function Pagination({
  meta,
  onPageChange,
  disabled,
  lang = "id",
}: {
  meta?: PageMeta
  onPageChange: (page: number) => void
  disabled?: boolean
  lang?: "id" | "en"
}) {
  if (!meta || meta.totalPages <= 1) return null

  return (
    <nav
      aria-label={lang === "id" ? "Navigasi halaman" : "Pagination"}
      className="flex items-center justify-center gap-3"
    >
      <Button
        size="sm"
        variant="outline"
        icon={<FiChevronLeft />}
        disabled={disabled || meta.page <= 1}
        onClick={() => onPageChange(meta.page - 1)}
      >
        {lang === "id" ? "Sebelumnya" : "Previous"}
      </Button>
      <span className="label text-muted text-xs font-bold" aria-live="polite">
        {lang === "id" ? "Halaman" : "Page"} {meta.page} / {meta.totalPages}
      </span>
      <Button
        size="sm"
        variant="outline"
        disabled={disabled || meta.page >= meta.totalPages}
        onClick={() => onPageChange(meta.page + 1)}
      >
        {/* Button membungkus children dalam <span>; ikon kanan perlu flex sendiri */}
        <span className="inline-flex items-center gap-1.5">
          {lang === "id" ? "Berikutnya" : "Next"}
          <FiChevronRight />
        </span>
      </Button>
    </nav>
  )
}
