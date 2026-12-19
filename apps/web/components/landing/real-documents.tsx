import type { ReactNode } from "react";
import { Inter } from "next/font/google";
import {
  FiBookmark,
  FiBriefcase,
  FiMoreHorizontal,
  FiShare2,
} from "react-icons/fi";
import { cn } from "@/lib/utils";
import { sampleJobTitle, sampleRewrite } from "./sample";

// Template CV ATS yang umum dipakai (dan CV pemilik produk ini) memakai sans
// netral seperti Inter. Lowongannya memakai font sistem, sama seperti LinkedIn.
const inter = Inter({ subsets: ["latin"], display: "swap" });

const systemSans =
  "font-[-apple-system,system-ui,BlinkMacSystemFont,'Segoe_UI',Roboto,'Helvetica_Neue',Arial,sans-serif]";

/** Teks yang tidak dipakai untuk pencocokan. Tetap ada bentuknya, isinya tak terbaca. */
function Fog({ children }: { children: ReactNode }) {
  return <span className="blur-[3px] select-none">{children}</span>;
}

function Mark({ on, children }: { on: boolean; children: ReactNode }) {
  return (
    <span className="marker" data-on={on}>
      {children}
    </span>
  );
}

/** Garis bergelombang merah: faktanya belum ada, atau belum disebut dengan jelas. */
function Wavy({ on, children }: { on: boolean; children: ReactNode }) {
  return (
    <span
      className={cn(
        "underline decoration-transparent decoration-wavy decoration-2 underline-offset-4 transition-[text-decoration-color] duration-500 [transition-delay:0.7s]",
        on && "decoration-pen",
      )}
    >
      {children}
    </span>
  );
}

function Note({
  on,
  children,
  className,
}: {
  on: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "scrawl block text-lg leading-none font-bold text-pen transition-opacity duration-500 [transition-delay:0.9s] sm:text-xl",
        on ? "opacity-100" : "opacity-0",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Halaman detail lowongan bergaya LinkedIn. Perusahaannya fiktif. */
/** `compact` hanya menyisakan kepala lowongan dan daftar kualifikasi. */
export function JobPosting({
  on,
  compact = false,
}: {
  on: boolean;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        systemSans,
        "overflow-hidden rounded-lg border border-[#e0dfdc] bg-white text-[#191919] shadow-lift",
      )}
    >
      <div className="p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded bg-[#5b3a29] text-[0.7rem] font-bold text-[#f4d9a6]">
              TK
            </span>
            <span className="text-sm font-semibold">Tanakita Kopi</span>
          </div>
          <div className="flex gap-3 text-[#666]">
            <FiShare2 className="size-5" />
            <FiMoreHorizontal className="size-5" />
          </div>
        </div>

        <p className="mt-3 text-[1.45rem] leading-tight font-semibold tracking-[-0.01em]">
          {sampleJobTitle}
        </p>
        <p className="mt-1.5 text-sm text-[#666]">
          Bandung, Jawa Barat · 2 minggu lalu ·{" "}
          <span className="text-[#01754f]">47 pelamar</span>
        </p>

        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          <span className="flex items-center gap-1.5 rounded bg-[#edf3f8] px-2 py-0.5 font-semibold text-[#004182]">
            <FiBriefcase className="size-3.5" /> Hybrid
          </span>
          <span className="rounded bg-[#edf3f8] px-2 py-0.5 font-semibold text-[#004182]">
            Full-time
          </span>
          <span className="rounded bg-[#f3f2ef] px-2 py-0.5 text-[#666]">
            Entry level
          </span>
        </div>

        <div className="mt-4 flex gap-2">
          <span className="rounded-full bg-[#0a66c2] px-5 py-1.5 font-semibold text-white">
            Easy Apply
          </span>
          <span className="flex items-center gap-1.5 rounded-full border border-[#0a66c2] px-4 py-1.5 font-semibold text-[#0a66c2]">
            <FiBookmark className="size-4" /> Save
          </span>
        </div>
      </div>

      <div className="border-t border-[#e0dfdc] p-5 text-sm leading-relaxed sm:p-6">
        <p className="text-lg font-semibold">About the job</p>
        <p className={cn("mt-2", compact && "hidden")}>
          <Fog>
            Tanakita Kopi sedang mencari Content Marketing Specialist untuk
            menjaga suara merek kami di kanal digital dan menumbuhkan komunitas
            pencinta kopi lokal.
          </Fog>
        </p>

        <p className={cn("font-semibold", compact ? "mt-2" : "mt-4")}>
          Kualifikasi
        </p>
        <ul className="mt-1.5 list-disc space-y-1.5 pl-5">
          <li>
            Berpengalaman <Mark on={on}>mengelola media sosial</Mark> brand
          </li>
          <li>
            Mampu <Mark on={on}>menulis konten</Mark> yang sesuai dengan suara
            merek
          </li>
          <li>
            Terbiasa <Wavy on={on}>menganalisis performa konten</Wavy>
            <Note on={on}>faktanya ada, tapi belum disebut</Note>
          </li>
          <li>
            Memahami dasar <Wavy on={on}>SEO</Wavy>
            <Note on={on}>belum ada di CV</Note>
          </li>
          <li>
            Nilai tambah: bisa <Mark on={on}>desain grafis</Mark> sederhana
          </li>
        </ul>

        <p className={cn("mt-4 font-semibold", compact && "hidden")}>
          <Fog>Yang kami tawarkan</Fog>
        </p>
        <ul
          className={cn("mt-1.5 list-disc space-y-1 pl-5", compact && "hidden")}
        >
          <li>
            <Fog>Jam kerja fleksibel dan dua hari WFH per minggu</Fog>
          </li>
          <li>
            <Fog>Jatah kopi gratis setiap hari kerja</Fog>
          </li>
        </ul>
      </div>
    </div>
  );
}

function CvSection({ title }: { title: string }) {
  return (
    <p className="mt-4 border-b border-[#1a1a1a] pb-0.5 text-[1.05em] font-bold">
      {title}
    </p>
  );
}

function CvRow({
  left,
  right,
  italic,
}: {
  left: ReactNode;
  right: ReactNode;
  italic?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className={italic ? "italic" : "font-bold"}>{left}</span>
      <span className="shrink-0 text-[#555]">{right}</span>
    </div>
  );
}

/** Satu halaman CV format ATS: satu kolom, judul bagian bergaris, tanggal rata kanan. */
/** `compact` memotong CV sampai bagian yang dicocokkan: pengalaman terakhir dan keahlian. */
export function ResumePage({
  on,
  compact = false,
}: {
  on: boolean;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        inter.className,
        "rounded-[2px] bg-white px-6 py-7 text-[0.7rem] leading-[1.45] text-[#1a1a1a] shadow-lift sm:px-9 sm:py-9 sm:text-[0.78rem]",
      )}
    >
      <p className="text-center text-[1.9em] leading-none font-bold tracking-tight">
        NADIA PRAMESWARI
      </p>
      <p className="mt-1.5 text-center">
        <Fog>
          +62 812 0000 0000 | Bandung, Indonesia | nadia.prameswari@email.com
        </Fog>
      </p>
      <p className="text-center text-[#2a5db0]">
        <Fog>linkedin.com/in/nadiaprameswari | portofolio-nadia.com</Fog>
      </p>

      {!compact && (
        <>
          <CvSection title="Profil" />
          <p className="mt-1">
            <Fog>
              Staf media sosial dengan dua tahun pengalaman membangun akun brand
              F&amp;B lokal, dari perencanaan konten sampai produksi video
              pendek.
            </Fog>
          </p>
        </>
      )}

      <CvSection title="Pengalaman" />
      <div className="mt-1">
        <CvRow left="Kedai Lentera" right="Bandung" />
        <CvRow left="Staf Media Sosial" right="Feb 2024 – Sekarang" italic />
        <ul className="mt-0.5 list-disc space-y-0.5 pl-4">
          <li>
            <Mark on={on}>Mengelola akun Instagram dan TikTok</Mark>, lima
            posting per minggu.
          </li>
          <li>
            <Mark on={on}>Menulis caption dan naskah video</Mark> pendek.
          </li>
          <li>
            <Wavy on={on}>{sampleRewrite.before}</Wavy>
          </li>
          <li className={cn(compact && "hidden")}>
            <Fog>
              Berkoordinasi dengan barista untuk sesi foto menu musiman setiap
              kuartal.
            </Fog>
          </li>
        </ul>
      </div>
      <div className={cn("mt-2", compact && "hidden")}>
        <CvRow left={<Fog>Toko Buku Halaman</Fog>} right={<Fog>Bandung</Fog>} />
        <CvRow
          left={<Fog>Admin Media Sosial · Magang</Fog>}
          right={<Fog>Jul 2023 – Des 2023</Fog>}
          italic
        />
        <ul className="mt-0.5 list-disc space-y-0.5 pl-4">
          <li>
            <Fog>
              Menjadwalkan unggahan promosi buku baru dan membalas pesan
              pembaca.
            </Fog>
          </li>
          <li>
            <Fog>
              Membantu acara bedah buku bulanan, dari poster sampai dokumentasi.
            </Fog>
          </li>
        </ul>
      </div>

      <CvSection title="Keahlian" />
      <p className="mt-1">
        <span className="font-bold">Tools: </span>
        <Mark on={on}>Canva</Mark>, CapCut, Meta Business Suite
      </p>
      <p>
        <span className="font-bold">Bahasa: </span>
        <Fog>Indonesia (native), Inggris (menengah)</Fog>
      </p>

      <div className={cn(compact && "hidden")}>
        <CvSection title="Pendidikan" />
        <div className="mt-1">
          <CvRow
            left={<Fog>D3 Hubungan Masyarakat</Fog>}
            right={<Fog>2020 – 2023</Fog>}
          />
          <p className="italic">
            <Fog>Politeknik Negeri Bandung</Fog>
          </p>
        </div>
      </div>
    </div>
  );
}

/** Arti tanda pada kedua dokumen. */
export function MatchLegend({ className }: { className?: string }) {
  return (
    <p
      className={cn(
        "flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink/75",
        className,
      )}
    >
      <span className="flex items-center gap-2">
        <span aria-hidden className="h-3 w-6 rounded-[2px] bg-yellow/65" />
        Sudah terbukti di CV
      </span>
      <span className="flex items-center gap-2">
        <span
          aria-hidden
          className="w-6 text-transparent underline decoration-pen decoration-wavy decoration-2 underline-offset-2"
        >
          xxx
        </span>
        Belum terlihat
      </span>
      <span>Contoh fiktif, bagian lain diburamkan</span>
    </p>
  );
}
