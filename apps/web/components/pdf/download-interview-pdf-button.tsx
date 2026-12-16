"use client"

import { useState } from "react"
import { FiDownload } from "react-icons/fi"
import { track } from "@/lib/analytics/track"
import { Button } from "@/components/ui/button"
import { useToast } from "@/components/ui/toast"
import type { InterviewStudyData } from "./interview-study-document"

/** Unduh lembar belajar PDF. Library PDF baru dimuat saat tombol ditekan agar halaman tetap ringan. */
export function DownloadInterviewPdfButton({ data }: { data: InterviewStudyData }) {
  const [busy, setBusy] = useState(false)
  const { toast } = useToast()
  const id = data.lang === "id"

  async function download() {
    setBusy(true)
    try {
      const [{ pdf }, { InterviewStudyDocument }] = await Promise.all([
        import("@react-pdf/renderer"),
        import("./interview-study-document"),
      ])
      const blob = await pdf(<InterviewStudyDocument data={data} />).toBlob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      const slug = data.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "interview"
      a.href = url
      a.download = `materi-${slug}-dilirik.pdf`
      a.click()
      URL.revokeObjectURL(url)
      track("export_downloaded", { format: "pdf", module: "interview" })
    } catch {
      toast(id ? "Gagal membuat PDF. Coba lagi." : "Could not create the PDF. Try again.", "error")
    } finally {
      setBusy(false)
    }
  }

  return (
    <Button variant="outline" size="sm" icon={<FiDownload />} onClick={download} isLoading={busy} disabled={busy}>
      {busy ? (id ? "Menyiapkan PDF" : "Preparing PDF") : id ? "Unduh sebagai PDF" : "Download as PDF"}
    </Button>
  )
}
