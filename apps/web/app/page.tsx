import Link from "next/link"
import { Plus_Jakarta_Sans } from "next/font/google"
import { FiPlus } from "react-icons/fi"
import {
  DEFAULT_ANALYSIS_QUOTA,
  DEFAULT_COVER_LETTER_QUOTA,
  DEFAULT_DISCOVERY_QUOTA,
  DEFAULT_INTERVIEW_QUOTA,
} from "@dilirik/shared"
import { Closing } from "@/components/landing/closing"
import { CoverLetterDemo } from "@/components/landing/cover-letter-demo"
import { CvStory } from "@/components/landing/cv-story"
import { Hero } from "@/components/landing/hero"
import { InterviewDemo } from "@/components/landing/interview-demo"
import { Reveal, ScrollFill, SplitText } from "@/components/landing/reveal"
import { SiteHeader } from "@/components/landing/site-header"
import { SmoothScroll } from "@/components/landing/smooth-scroll"
import { TrackerDemo } from "@/components/landing/tracker-demo"
import { DilirikLogo } from "@/components/ui/logo"
import { faqItems } from "@/lib/seo/faq"

// Dirancang studio huruf Indonesia (Tokotype) dan tebalnya sampai 800, jadi satu
// keluarga cukup untuk judul dan isi. Tulisan tangan hanya dipakai untuk coretan.
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], display: "swap" })

const footerLinks = [
  { href: "/pricing", label: "Harga" },
  { href: "/legal/privacy", label: "Kebijakan privasi" },
  { href: "/legal/terms", label: "Ketentuan layanan" },
  { href: "mailto:support@dilirik.tech", label: "support@dilirik.tech" },
]

const footerLinkClass =
  "inline-flex min-h-11 items-center font-semibold text-ink/80 hover:text-ink hover:underline active:text-pen"

export default function LandingPage() {
  return (
    <div className={`${jakarta.className} overflow-x-clip bg-paper text-ink`}>
      <SmoothScroll />
      <a href="#isi" className="skip-link">
        Langsung ke isi
      </a>
      <SiteHeader />

      <main id="isi">
        <Hero />
        <CvStory />
        <CoverLetterDemo />
        <TrackerDemo />
        <InterviewDemo />

        <section aria-labelledby="judul-kuota" className="py-24 lg:py-36">
          <div className="shell">
            <SplitText
              id="judul-kuota"
              effect="rise"
              text="Gratis selama beta, tanpa kartu kredit"
              className="text-xl font-extrabold tracking-tight sm:text-2xl"
            />
            <ScrollFill
              className="mt-6 max-w-[26ch] text-[clamp(1.9rem,5.2vw,4.25rem)] leading-[1.18] font-extrabold tracking-[-0.03em]"
              parts={[
                "Tiap bulan kamu dapat ",
                { mark: `${DEFAULT_ANALYSIS_QUOTA} analisis CV` },
                ", ",
                { mark: `${DEFAULT_DISCOVERY_QUOTA} pencarian lowongan` },
                ", ",
                { mark: `${DEFAULT_INTERVIEW_QUOTA} latihan interview` },
                ", dan ",
                { mark: `${DEFAULT_COVER_LETTER_QUOTA} surat lamaran` },
                ".",
              ]}
            />
            <Reveal>
              <p className="mt-8 max-w-[36rem] text-lg leading-relaxed text-ink/80">
                Kuota terisi lagi tiap awal bulan. Kalau analisisnya gagal di tengah jalan, kuotanya dikembalikan.
              </p>
              <Link
                href="/pricing"
                className="mt-4 inline-flex min-h-11 items-center font-bold underline decoration-2 underline-offset-4 hover:decoration-pen active:text-pen"
              >
                Lihat halaman harga
              </Link>
            </Reveal>
          </div>
        </section>

        <section aria-labelledby="judul-faq" className="border-t border-line py-20 lg:py-28">
          <div className="shell grid gap-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-16">
            <SplitText
              id="judul-faq"
              effect="rise"
              text="Yang sering bikin ragu"
              className="text-4xl leading-[1.05] font-extrabold tracking-[-0.03em] text-balance sm:text-5xl lg:sticky lg:top-28 lg:self-start"
            />
            <Reveal list className="divide-y divide-line">
              {faqItems.map((item) => (
                <details key={item.q} className="faq-item group">
                  <summary className="flex min-h-16 list-none items-center justify-between gap-6 py-5 text-lg font-bold hover:text-pen [&::-webkit-details-marker]:hidden">
                    {item.q}
                    <FiPlus
                      aria-hidden
                      className="h-5 w-5 shrink-0 transition-transform duration-200 group-open:rotate-45"
                    />
                  </summary>
                  <p className="max-w-[38rem] pb-7 text-base leading-relaxed text-ink/80 sm:text-lg">{item.a}</p>
                </details>
              ))}
            </Reveal>
          </div>
        </section>

        <Closing />
      </main>

      <footer className="shell flex flex-col gap-6 py-10 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <DilirikLogo iconClassName="h-8 w-8" />
          <span className="font-extrabold tracking-tight">Dilirik</span>
        </div>
        <ul className="flex flex-wrap gap-x-7 text-sm">
          {footerLinks.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className={footerLinkClass}>
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </footer>
    </div>
  )
}
