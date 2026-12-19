"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  motion,
  useMotionTemplate,
  useScroll,
  useTransform,
} from "framer-motion";
import { PrimaryCta } from "./cta";
import { PenScore } from "./pen";
import { JobPosting, MatchLegend, ResumePage } from "./real-documents";
import { Magnet, SplitText } from "./reveal";
import { scoreBefore } from "./sample";

/** Coretan di headline: CV distabilo, "dilirik" ditulis ulang dan dilingkari pena. */
const headlineMarks = [
  {
    from: 3,
    count: 2,
    render: (words: ReactNode) => (
      <span className="marker" data-on="true">
        {words}
      </span>
    ),
  },
  {
    from: 6,
    count: 1,
    render: (words: ReactNode) => (
      <span className="relative mx-[0.12em] inline-block px-[0.1em] text-pen">
        <span className="scrawl text-[1.3em] leading-[0.8] tracking-normal">
          {words}
        </span>
        <svg
          aria-hidden
          viewBox="0 0 200 100"
          preserveAspectRatio="none"
          fill="none"
          className="pointer-events-none absolute -inset-x-[0.14em] -inset-y-[0.08em] h-[calc(100%+0.16em)] w-[calc(100%+0.28em)] overflow-visible [--pen-delay:1.4s]"
        >
          <path
            d="M150 10C96 0 20 10 8 48c-9 36 52 50 108 46 52-4 82-22 78-48C189 20 142 6 76 12"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            className="pen-stroke"
            pathLength={1}
          />
        </svg>
      </span>
    ),
  },
];

/** Ukuran kanvas dokumen. Di layar yang lebih sempit seluruh kanvas diskalakan, bukan disusun ulang. */
const CANVAS_W = 670;
const CANVAS_H = 560;

/**
 * Skala dihitung CSS, bukan JavaScript, supaya ukurannya sudah benar sejak
 * gambar pertama dan kertasnya tidak tampil besar lalu mengecil saat halaman
 * dimuat. tan(atan2()) adalah cara CSS membagi dua panjang jadi angka.
 */
const canvasFrame = {
  "--fit": `min(1, tan(atan2(100cqw, ${CANVAS_W}px)))`,
  height: `calc(${CANVAS_H}px * var(--fit))`,
} as CSSProperties;

/**
 * Hero: CV format ATS dan lowongan dari LinkedIn, dua benda yang memang
 * dipegang pelamar, sudah ditandai seperti hasil Dilirik. Lowongan di
 * belakang, CV di depan, nilai menempel di pojok CV. Keduanya versi ringkas:
 * hanya bagian yang dicocokkan, supaya tumpukannya seimbang dengan judul.
 */
export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const [marked, setMarked] = useState(false);

  useEffect(() => {
    // Stabilo baru disapukan setelah kertasnya mendarat.
    const timer = window.setTimeout(() => setMarked(true), 900);
    return () => window.clearTimeout(timer);
  }, []);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  const job = useTransform(scrollYProgress, [0, 1], [0, -40]);
  const resume = useTransform(scrollYProgress, [0, 1], [0, -110]);
  const score = useTransform(scrollYProgress, [0, 1], [0, -200]);
  const jobY = useMotionTemplate`${job}px`;
  const resumeY = useMotionTemplate`${resume}px`;
  const scoreY = useMotionTemplate`${score}px`;

  return (
    <section ref={ref} className="relative overflow-clip border-b border-line">
      <div className="shell grid items-center gap-x-12 gap-y-12 py-12 lg:min-h-[calc(100dvh-4rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:py-16">
        <div>
          <SplitText
            as="h1"
            onLoad
            effect="rise"
            text="Cari tahu kenapa CV kamu belum dilirik"
            marks={headlineMarks}
            className="load-marks text-[clamp(2.5rem,4.1vw,3.6rem)] leading-[1.02] font-extrabold tracking-[-0.035em] text-balance"
          />
          <p className="load-fade [--load-delay:0.35s] mt-6 max-w-[30rem] text-lg leading-relaxed text-ink/80 sm:text-xl">
            Unggah CV kamu, tempel lowongan dari LinkedIn atau situs mana pun.
            Dilirik menandai syarat yang sudah terbukti, yang belum terlihat,
            dan kalimat yang perlu ditulis ulang.
          </p>
          <div className="load-fade mt-8 flex flex-wrap items-center gap-3 [--load-delay:0.45s]">
            <Magnet>
              <PrimaryCta />
            </Magnet>
            <a
              href="#cara-kerja"
              className="inline-flex h-13 items-center rounded-xl border-2 border-ink/25 px-6 font-bold transition-colors hover:border-ink active:bg-ink/5"
            >
              Lihat cara kerjanya
            </a>
          </div>
        </div>

        <figure className="min-w-0">
          <div aria-hidden className="@container">
            <div className="relative" style={canvasFrame}>
              <div
                className="absolute top-0 left-0 origin-top-left"
                style={{
                  width: CANVAS_W,
                  height: CANVAS_H,
                  transform: "scale(var(--fit))",
                }}
              >
                <motion.div
                  style={{ y: jobY }}
                  className="absolute top-0 left-0 w-[380px] motion-reduce:transform-none!"
                >
                  <div className="load-drop -rotate-2 [--load-delay:0.2s]">
                    <JobPosting on={marked} compact />
                  </div>
                </motion.div>

                <motion.div
                  style={{ y: resumeY }}
                  className="absolute top-[118px] left-[302px] w-[368px] motion-reduce:transform-none!"
                >
                  <div className="load-drop rotate-[1.5deg] [--load-delay:0.4s]">
                    <ResumePage on={marked} compact />
                  </div>
                </motion.div>

                <motion.div
                  style={{ y: scoreY }}
                  className="absolute top-[4px] left-[520px] motion-reduce:transform-none!"
                >
                  <div className="load-drop rotate-3 rounded-sm bg-panel p-1.5 shadow-lift [--load-delay:1.1s] [--pen-delay:1.5s]">
                    <PenScore score={scoreBefore} className="scale-90" />
                  </div>
                </motion.div>
              </div>
            </div>
          </div>
          <MatchLegend className="load-fade mt-6 [--load-delay:1.4s] lg:justify-end" />
          <figcaption className="sr-only">
            Contoh ilustrasi: lowongan Content Marketing Specialist dari
            LinkedIn dan CV seorang staf media sosial. Syarat yang sudah ada di
            CV distabilo, SEO dan analisis konten belum terlihat, dan skornya{" "}
            {scoreBefore} dari 100.
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
