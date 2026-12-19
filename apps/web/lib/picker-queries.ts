"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"
import type { PageMeta } from "@dilirik/shared"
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

type PickerPage<T> = { meta: PageMeta; selected: T | null }

/**
 * Pemilih bertahap per halaman (persiapan interview). `selected` dikirim supaya
 * item yang dipilih tetap bisa ditampilkan walau ada di halaman lain.
 */
export function useCvPicker(params: { page: number; q: string; selected: string | null }) {
  return useQuery({
    queryKey: ["cvs", "picker", params],
    placeholderData: keepPreviousData,
    queryFn: async () =>
      (
        await api.get<PickerPage<CvOptionItem> & { cvs: CvOptionItem[] }>("/api/cv/picker", {
          params: { page: params.page, q: params.q || undefined, selected: params.selected ?? undefined },
        })
      ).data,
  })
}

export function useJobPicker(params: { page: number; q: string; selected: string | null }) {
  return useQuery({
    queryKey: ["jobs", "picker", params],
    placeholderData: keepPreviousData,
    queryFn: async () =>
      (
        await api.get<PickerPage<JobOptionItem> & { jobs: JobOptionItem[] }>("/api/jobs/picker", {
          params: { page: params.page, q: params.q || undefined, selected: params.selected ?? undefined },
        })
      ).data,
  })
}
