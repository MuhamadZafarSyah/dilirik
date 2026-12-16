"use client"

import { useState } from "react"
import Link from "next/link"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { FiCheck, FiColumns } from "react-icons/fi"
import { api, errorMessage } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { useToast } from "@/components/ui/toast"

/** Masukkan lowongan tersimpan ke kanban lamaran (status Disimpan, tanpa CV). Setelah berhasil berubah jadi tautan ke detail lamaran. */
export function AddToTrackerButton({
  jobId,
  size = "sm",
  variant = "outline",
}: {
  jobId: string
  size?: "sm" | "md" | "lg"
  variant?: "outline" | "secondary" | "primary"
}) {
  const { toast } = useToast()
  const qc = useQueryClient()
  const [applicationId, setApplicationId] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: async () =>
      (await api.post<{ application: { id: string } }>("/api/applications", { jobPostingId: jobId })).data.application,
    onSuccess: (app) => {
      setApplicationId(app.id)
      qc.invalidateQueries({ queryKey: ["applications"] })
      toast("Lowongan ditambahkan ke tracker.", "success")
    },
    onError: (err) => toast(errorMessage(err), "error"),
  })

  if (applicationId) {
    return (
      <Link href={`/app/applications/${applicationId}`}>
        <Button size={size} variant="ghost" icon={<FiCheck />} className="text-green">
          Di tracker
        </Button>
      </Link>
    )
  }

  return (
    <Button
      size={size}
      variant={variant}
      icon={<FiColumns />}
      onClick={() => mutation.mutate()}
      isLoading={mutation.isPending}
      disabled={mutation.isPending}
    >
      Ke tracker
    </Button>
  )
}
