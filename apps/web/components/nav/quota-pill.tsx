"use client"

import { useEffect, useId, useRef, useState } from "react"
import Link from "next/link"
import { motion } from "framer-motion"
import { FiAlertTriangle, FiFileText, FiMail, FiMic, FiZap } from "react-icons/fi"
import type { IconType } from "react-icons"
import { useQuery } from "@tanstack/react-query"
import { api, type QuotaInfo } from "@/lib/api"
import { useI18n } from "@/lib/i18n"
import { cn } from "@/lib/utils"

type QuotaRow = {
  key: string
  label: string
  icon: IconType
  href: string
  data: QuotaInfo | null
}

/** Satu fitur = satu query. Key sama dengan halaman fitur, jadi ikut ter-invalidasi saat kuota terpakai. */
function useQuota(queryKey: string, url: string) {
  return useQuery({
    queryKey: [queryKey],
    queryFn: async () => (await api.get<QuotaInfo>(url)).data,
  }).data ?? null
}

function tone(percent: number) {
  return percent > 40 ? "bg-green" : percent > 15 ? "bg-yellow" : "bg-red"
}

/**
 * Sisa kuota SELALU terlihat di header. Pil menampilkan kuota analisis; hover, fokus, atau klik
 * membuka rincian semua fitur berkuota (analisis, latihan interview, surat lamaran).
 */
export function QuotaPill() {
  const { t, lang } = useI18n()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const panelId = useId()

  const analysis = useQuota("quota", "/api/analyze/quota")
  const interview = useQuota("interview-quota", "/api/interview/quota")
  const coverLetter = useQuota("cover-letter-quota", "/api/cover-letters/quota")

  // Tutup dengan Escape atau klik di luar
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("keydown", onKey)
    document.addEventListener("mousedown", onDown)
    return () => {
      document.removeEventListener("keydown", onKey)
      document.removeEventListener("mousedown", onDown)
    }
  }, [open])

  if (!analysis) return null
  const isUnlimited = analysis.quota === null
  const remaining = analysis.remaining ?? 0
  const total = analysis.quota ?? 10
  const exhausted = !isUnlimited && remaining <= 0
  const percent = isUnlimited ? 100 : Math.round((remaining / total) * 100)

  const rows: QuotaRow[] = [
    { key: "analysis", label: lang === "id" ? "Analisis CV" : "CV analysis", icon: FiFileText, href: "/app/analyze", data: analysis },
    { key: "interview", label: lang === "id" ? "Latihan interview" : "Mock interview", icon: FiMic, href: "/app/interview", data: interview },
    { key: "cover", label: lang === "id" ? "Surat lamaran" : "Cover letters", icon: FiMail, href: "/app/cover-letters", data: coverLetter },
  ]

  return (
    <div
      ref={rootRef}
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <motion.button
        type="button"
        whileTap={{ scale: 0.97 }}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-haspopup="true"
        className={cn(
          "label relative inline-flex cursor-pointer items-center gap-2 rounded-full border-2 px-3.5 py-1.5 text-xs font-bold shadow-paper backdrop-blur-xs transition-colors",
          exhausted
            ? "border-red/80 bg-red/15 text-red hover:bg-red/25"
            : "border-line bg-panel/90 text-ink hover:border-ink"
        )}
      >
        {exhausted ? (
          <FiAlertTriangle className="text-red h-4 w-4" aria-hidden="true" />
        ) : (
          <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
            <span className="bg-green absolute inline-flex h-full w-full animate-ping rounded-full opacity-75" />
            <span className="bg-green relative inline-flex h-2.5 w-2.5 rounded-full" />
          </span>
        )}

        {isUnlimited ? (
          <span className="flex items-center gap-1">
            <FiZap className="text-yellow fill-yellow h-3.5 w-3.5" aria-hidden="true" /> ∞ Pro
          </span>
        ) : (
          <span>
            {remaining}/{total} {t("quotaLeft")}
          </span>
        )}

        {!isUnlimited && (
          <span className="bg-line/50 ml-1 h-1.5 w-12 overflow-hidden rounded-full" aria-hidden="true">
            <motion.span
              initial={{ width: 0 }}
              animate={{ width: `${percent}%` }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className={cn("block h-full rounded-full", tone(percent))}
            />
          </span>
        )}
      </motion.button>

      {open && (
        <div
          id={panelId}
          role="region"
          aria-label={lang === "id" ? "Sisa kuota semua fitur" : "Remaining quota for all features"}
          className="absolute right-0 top-full z-50 w-72 pt-2"
        >
          <div className="bg-panel border-line shadow-lift space-y-3 rounded-2xl border-2 p-4">
            <p className="hand text-xl font-bold text-ink">
              {lang === "id" ? "Sisa kuota bulan ini" : "Quota left this month"}
            </p>

            <ul className="space-y-3">
              {rows.map(({ key, label, icon: Icon, href, data }) => {
                const unlimited = data?.quota === null
                const left = data?.remaining ?? 0
                const max = data?.quota ?? 0
                const pct = unlimited ? 100 : max > 0 ? Math.round((left / max) * 100) : 0
                const out = !!data && !unlimited && left <= 0
                return (
                  <li key={key}>
                    <Link
                      href={out ? "/pricing" : href}
                      onClick={() => setOpen(false)}
                      className="hover:bg-line/30 block space-y-1.5 rounded-lg px-2 py-1.5 transition-colors"
                    >
                      <span className="flex items-center justify-between gap-2 text-xs font-bold text-ink">
                        <span className="flex items-center gap-1.5">
                          <Icon className="text-muted h-3.5 w-3.5" aria-hidden="true" />
                          {label}
                        </span>
                        <span className={cn(out && "text-red")}>
                          {!data ? "…" : unlimited ? "∞" : `${left}/${max}`}
                        </span>
                      </span>
                      <span className="bg-line/50 block h-1.5 overflow-hidden rounded-full" aria-hidden="true">
                        <span
                          className={cn("block h-full rounded-full transition-all", out ? "bg-red" : tone(pct))}
                          style={{ width: `${data ? pct : 0}%` }}
                        />
                      </span>
                      {out && (
                        <span className="text-red block text-[11px] font-semibold">
                          {lang === "id" ? "Habis. Lihat paket" : "Used up. See plans"}
                        </span>
                      )}
                    </Link>
                  </li>
                )
              })}
            </ul>

            {analysis.resetAt && (
              <p className="text-muted text-[11px]">
                {lang === "id" ? "Reset " : "Resets "}
                {new Date(analysis.resetAt).toLocaleDateString(lang === "id" ? "id-ID" : "en-US", {
                  day: "numeric",
                  month: "long",
                })}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
