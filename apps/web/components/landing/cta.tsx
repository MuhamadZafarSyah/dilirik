"use client"

import Link from "next/link"
import { useSession } from "@/lib/auth-client"
import { cn } from "@/lib/utils"

const base =
  "inline-flex min-h-11 items-center justify-center rounded-xl px-5 font-bold whitespace-nowrap transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-px active:scale-[0.98]"

const sizes = { md: "h-11 text-sm", lg: "h-13 px-7 text-base" } as const

const tones = {
  ink: "bg-ink text-paper hover:bg-ink/90",
  paper: "bg-panel text-ink hover:bg-paper",
} as const

/** CTA utama. Pengunjung yang sudah masuk diarahkan ke dashboard. */
export function PrimaryCta({
  size = "lg",
  tone = "ink",
  className,
}: {
  size?: keyof typeof sizes
  tone?: keyof typeof tones
  className?: string
}) {
  const { data: session } = useSession()
  return (
    <Link href={session ? "/app" : "/register"} className={cn(base, sizes[size], tones[tone], className)}>
      {session ? "Buka dashboard" : "Daftar gratis"}
    </Link>
  )
}

/** Tautan masuk, disembunyikan kalau sesi masih aktif. */
export function LoginLink({ className }: { className?: string }) {
  const { data: session } = useSession()
  if (session) return null
  return (
    <Link href="/login" className={className}>
      Masuk
    </Link>
  )
}
