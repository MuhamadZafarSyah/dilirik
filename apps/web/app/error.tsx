"use client"

import { useEffect } from "react"
import Link from "next/link"
import { FiHome, FiRotateCw } from "react-icons/fi"
import { primaryActionClass, secondaryActionClass, StateScreen } from "@/components/ui/state-screen"

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <StateScreen
      character="santai"
      quote="Tenang, ini bukan salah jawabanmu."
      code="Ups!"
      title="Halaman ini gagal dimuat"
      description="Ada yang tersendat saat menampilkannya. Coba muat ulang; kalau masih gagal, tunggu sebentar lalu coba lagi."
      footnote={error.digest ? `Kode error untuk dilaporkan: ${error.digest}` : undefined}
    >
      <button type="button" onClick={reset} className={primaryActionClass}>
        <FiRotateCw aria-hidden /> Coba lagi
      </button>
      <Link href="/" className={secondaryActionClass}>
        <FiHome aria-hidden /> Ke halaman utama
      </Link>
    </StateScreen>
  )
}
