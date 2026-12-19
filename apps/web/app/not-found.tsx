import Link from "next/link"
import { FiArrowLeft, FiHome } from "react-icons/fi"
import { primaryActionClass, secondaryActionClass, StateScreen } from "@/components/ui/state-screen"

export default function NotFound() {
  return (
    <StateScreen
      character="tegas"
      quote="Halaman ini tidak ada di riwayat kami."
      code="404"
      title="Halaman yang kamu cari tidak ketemu"
      description="Mungkin sudah dipindahkan atau dihapus, atau alamatnya salah ketik."
    >
      <Link href="/app" className={primaryActionClass}>
        <FiArrowLeft aria-hidden /> Ke dashboard
      </Link>
      <Link href="/" className={secondaryActionClass}>
        <FiHome aria-hidden /> Ke halaman utama
      </Link>
    </StateScreen>
  )
}
