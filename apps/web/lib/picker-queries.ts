"use client"

import { useQuery } from "@tanstack/react-query"
import { api } from "@/lib/api"

export type CvOptionItem = {
  id: string
  title: string
  language: string
  version: number
  parentCvId: string | null
  createdAt: string
}

export type JobOptionItem = {
  id: string
  parsedJson: { jobTitle?: string; company?: string | null }
  createdAt: string
}

/**
 * Data dropdown pemilih, terpisah dari halaman list yang dipaginasi. Key tetap
 * di bawah ["cvs"] / ["jobs"] supaya invalidasi yang sudah ada ikut berlaku.
 */
export function useCvOptions(enabled = true) {
  return useQuery({
    queryKey: ["cvs", "options"],
    enabled,
    queryFn: async () => (await api.get<{ cvs: CvOptionItem[] }>("/api/cv/options")).data.cvs,
  })
}

export function useJobOptions(enabled = true) {
  return useQuery({
    queryKey: ["jobs", "options"],
    enabled,
    queryFn: async () => (await api.get<{ jobs: JobOptionItem[] }>("/api/jobs/options")).data.jobs,
  })
}
