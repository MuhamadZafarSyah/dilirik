import type { ReactNode } from "react"
import Image from "next/image"

export const primaryActionClass =
  "inline-flex min-h-13 items-center justify-center gap-2 rounded-xl border-2 border-ink bg-ink px-6 font-bold text-paper transition-colors hover:bg-ink/85 active:scale-[0.98]"
export const secondaryActionClass =
  "inline-flex min-h-13 items-center justify-center gap-2 rounded-xl border-2 border-ink/25 px-6 font-bold text-ink transition-colors hover:border-ink active:scale-[0.98]"

/**
 * Layar penuh untuk halaman hilang dan error: salah satu pewawancara "menanyai"
 * kejadiannya, lalu penjelasan dan jalan keluar. Kodenya dilingkari pena merah
 * seperti koreksi di kertas CV.
 */
export function StateScreen({
  character,
  quote,
  code,
  title,
  description,
  children,
  footnote,
}: {
  character: "santai" | "netral" | "tegas" | "menekan"
  quote: string
  code: string
  title: string
  description: string
  children: ReactNode
  footnote?: string
}) {
  return (
    <main className="paper-texture flex min-h-dvh items-center justify-center overflow-x-clip px-5 py-10 text-ink">
      <div className="grid w-full max-w-4xl items-center gap-x-14 gap-y-8 md:grid-cols-[18rem_minmax(0,1fr)]">
        <figure className="mx-auto flex w-full max-w-[18rem] flex-col items-center">
          <blockquote className="relative rounded-2xl border-2 border-ink bg-panel px-5 py-3 text-center shadow-paper">
            <p className="hand text-xl leading-snug font-bold">{quote}</p>
            <span
              aria-hidden
              className="absolute -bottom-2.5 left-1/2 size-4 -translate-x-1/2 rotate-45 border-r-2 border-b-2 border-ink bg-panel"
            />
          </blockquote>
          <div className="relative mt-4 size-44 md:size-64">
            <Image src={`/interviewers/${character}.svg`} alt="" fill priority unoptimized className="object-contain object-bottom" />
          </div>
          <span aria-hidden className="h-0.5 w-full rounded-full bg-ink/80" />
        </figure>

        <div className="text-center md:text-left">
          <p className="relative inline-block px-7 py-3 text-pen">
            <span className="scrawl text-7xl leading-none font-bold sm:text-8xl">{code}</span>
            <svg
              aria-hidden
              viewBox="0 0 200 100"
              preserveAspectRatio="none"
              fill="none"
              className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
            >
              <path
                d="M150 10C96 0 20 10 8 48c-9 36 52 50 108 46 52-4 82-22 78-48C189 20 142 6 76 12"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                pathLength={1}
                className="pen-stroke"
              />
            </svg>
          </p>
          <h1 className="mt-4 text-3xl leading-[1.1] font-extrabold tracking-tight text-balance sm:text-4xl">{title}</h1>
          <p className="mx-auto mt-3 max-w-[30rem] text-lg leading-relaxed text-ink/80 md:mx-0">{description}</p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center md:justify-start">{children}</div>
          {footnote && <p className="mt-5 text-xs text-muted">{footnote}</p>}
        </div>
      </div>
    </main>
  )
}
