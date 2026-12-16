import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"

/** Satu blok skeleton. Ukurannya diatur lewat className agar mengikuti elemen yang digantikan. */
export function Bone({ className }: { className?: string }) {
  return <div className={cn("bone rounded-lg", className)} aria-hidden="true" />
}

/** Beberapa baris teks dengan lebar berbeda, supaya terlihat seperti paragraf. */
function Lines({ widths, className }: { widths: string[]; className?: string }) {
  return (
    <div className={cn("space-y-2", className)}>
      {widths.map((w, i) => (
        <Bone key={i} className={cn("h-3.5", w)} />
      ))}
    </div>
  )
}

/** Pembungkus: status loading untuk pembaca layar. */
function Region({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div role="status" aria-busy="true" aria-label={label} className={className}>
      {children}
    </div>
  )
}

/** Kartu draft di /app/analyze: bar 5 langkah, judul, dua baris meta, tombol. */
export function DraftCardsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <Region label="Memuat draft" className="grid gap-5 sm:grid-cols-2">
      {Array.from({ length: count }, (_, i) => (
        <Card key={i} className="flex flex-col gap-4 p-5">
          <div className="space-y-2">
            <div className="flex justify-between">
              <Bone className="h-4 w-24" />
              <Bone className="h-4 w-12" />
            </div>
            <div className="flex gap-1">
              {Array.from({ length: 5 }, (_, k) => (
                <Bone key={k} className="h-1.5 flex-1 rounded-full" />
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Bone className="h-7 w-3/4" />
            <Bone className="h-3.5 w-1/3" />
            <Bone className="h-3.5 w-1/2" />
          </div>
          <div className="flex gap-2">
            <Bone className="h-9 flex-1" />
            <Bone className="h-9 w-9" />
          </div>
        </Card>
      ))}
    </Region>
  )
}

/** Hub analisis: header + kartu draft. */
export function AnalyzeHubSkeleton() {
  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <Bone className="h-9 w-64" />
          <Bone className="h-5 w-72" />
        </div>
        <Bone className="h-12 w-40" />
      </div>
      <div className="space-y-3">
        <Bone className="h-7 w-44" />
        <DraftCardsSkeleton />
      </div>
    </div>
  )
}

/** Kartu surat lamaran: judul + skor bulat, cuplikan, footer. */
export function CoverLetterCardsSkeleton({ count = 3 }: { count?: number }) {
  return (
    <Region label="Memuat surat lamaran" className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }, (_, i) => (
        <Card key={i} className="flex flex-col gap-4 p-5">
          <div className="flex items-start gap-3">
            <div className="flex-1 space-y-2">
              <Bone className="h-7 w-4/5" />
              <Bone className="h-3.5 w-1/2" />
            </div>
            <Bone className="h-12 w-12 rounded-full" />
          </div>
          <Lines widths={["w-full", "w-2/3"]} />
          <div className="border-line/60 flex items-center gap-2 border-t pt-3">
            <Bone className="h-5 w-20" />
            <Bone className="h-5 w-8" />
            <Bone className="h-4 w-14" />
          </div>
        </Card>
      ))}
    </Region>
  )
}

/** Halaman surat lamaran: header, judul, lalu kertas surat. */
export function CoverLetterListSkeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <Bone className="h-9 w-48" />
          <Bone className="h-4 w-32" />
        </div>
        <Bone className="h-12 w-44" />
      </div>
      <Bone className="h-11 w-full" />
      <CoverLetterCardsSkeleton />
    </div>
  )
}

export function CoverLetterDetailSkeleton() {
  return (
    <Region label="Memuat surat lamaran" className="mx-auto max-w-4xl space-y-6">
      <Bone className="h-4 w-40" />
      <div className="space-y-2">
        <Bone className="h-4 w-56" />
        <Bone className="h-9 w-2/3" />
      </div>
      <Card className="space-y-5 p-6 sm:p-8">
        <Lines widths={["w-1/3", "w-1/4"]} />
        <Lines widths={["w-full", "w-full", "w-11/12", "w-4/5"]} />
        <Lines widths={["w-full", "w-full", "w-10/12", "w-2/3"]} />
        <Lines widths={["w-full", "w-5/6", "w-1/2"]} />
      </Card>
    </Region>
  )
}

/** Hasil analisis: kartu skor, catatan, dua kolom gap, kartu saran. */
export function AnalysisResultSkeleton() {
  return (
    <Region label="Memuat hasil analisis" className="mx-auto max-w-4xl space-y-8">
      <Bone className="h-4 w-28" />
      <Card className="flex flex-col items-center gap-6 p-6 md:flex-row">
        <Bone className="h-44 w-44 shrink-0 rounded-full" />
        <div className="w-full flex-1 space-y-3">
          <Bone className="h-10 w-56" />
          <Bone className="h-3.5 w-64" />
          <div className="flex flex-wrap gap-2">
            <Bone className="h-6 w-24" />
            <Bone className="h-6 w-32" />
            <Bone className="h-6 w-28" />
          </div>
          <div className="flex gap-2">
            <Bone className="h-11 w-48" />
            <Bone className="h-11 w-40" />
          </div>
        </div>
      </Card>
      <Bone className="h-24 w-full" />
      <div className="grid gap-6 md:grid-cols-2">
        {[0, 1].map((c) => (
          <div key={c} className="space-y-2">
            <Bone className="h-6 w-40" />
            {[0, 1, 2].map((r) => (
              <Bone key={r} className="h-12 w-full rounded-xl" />
            ))}
          </div>
        ))}
      </div>
      <Card className="space-y-3">
        <Bone className="h-5 w-32" />
        <Lines widths={["w-full", "w-11/12", "w-2/3"]} />
        <Bone className="h-9 w-40" />
      </Card>
    </Region>
  )
}

/** Detail CV dan compare: judul + tombol, lalu dua kolom kartu berisi baris teks. */
export function CvDetailSkeleton() {
  return (
    <Region label="Memuat CV" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <Bone className="h-9 w-72" />
          <Bone className="h-3.5 w-40" />
        </div>
        <div className="flex gap-2">
          <Bone className="h-10 w-32" />
          <Bone className="h-10 w-44" />
          <Bone className="h-10 w-20" />
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        {[0, 1].map((c) => (
          <div key={c} className="space-y-4">
            {[0, 1, 2].map((r) => (
              <Card key={r} className="space-y-3">
                <Bone className="h-5 w-32" />
                <Lines widths={["w-full", "w-5/6", "w-2/3"]} />
              </Card>
            ))}
          </div>
        ))}
      </div>
    </Region>
  )
}

export function CompareSkeleton() {
  return (
    <Region label="Memuat perbandingan CV" className="space-y-6">
      <div className="space-y-2">
        <Bone className="h-9 w-64" />
        <Bone className="h-4 w-80" />
      </div>
      <Bone className="h-10 w-56" />
      <div className="grid gap-4 lg:grid-cols-2">
        {[0, 1].map((c) => (
          <Card key={c} className="space-y-3">
            <Bone className="h-5 w-28" />
            <Lines widths={["w-full", "w-full", "w-11/12", "w-full", "w-4/5", "w-full", "w-2/3"]} />
          </Card>
        ))}
      </div>
    </Region>
  )
}

/** Dashboard: kartu header, 3 kartu showcase, pipeline 5 kolom, analisis terbaru, banner surat lamaran. */
export function DashboardSkeleton() {
  return (
    <Region label="Memuat dashboard" className="mx-auto max-w-5xl space-y-6">
      <Card className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
        <div className="space-y-2">
          <div className="flex gap-2">
            <Bone className="h-5 w-28 rounded-full" />
            <Bone className="h-5 w-32 rounded-full" />
          </div>
          <Bone className="h-9 w-44" />
          <Bone className="h-4 w-72 max-w-full" />
        </div>
        <div className="flex gap-2">
          <Bone className="h-9 w-32" />
          <Bone className="h-9 w-36" />
          <Bone className="h-9 w-16" />
        </div>
      </Card>

      <div className="grid items-stretch gap-5 md:grid-cols-3">
        <Card className="flex flex-col items-center gap-3 p-5">
          <Bone className="h-7 w-32 self-start" />
          <Bone className="h-20 w-36 rounded-t-full rounded-b-none" />
          <Bone className="h-3 w-full" />
          <Bone className="h-8 w-40 self-end" />
        </Card>
        <Card className="space-y-3 p-5">
          <Bone className="h-7 w-40" />
          <Bone className="h-10 w-36" />
          <div className="flex gap-1.5">
            <Bone className="h-5 w-28 rounded-full" />
            <Bone className="h-5 w-24 rounded-full" />
          </div>
          <div className="flex gap-1">
            <Bone className="h-5 w-16" />
            <Bone className="h-5 w-20" />
            <Bone className="h-5 w-14" />
          </div>
          <Bone className="h-3 w-full" />
        </Card>
        <Card className="space-y-3 p-5">
          <Bone className="h-7 w-56 max-w-full" />
          <Lines widths={["w-full", "w-3/4"]} />
          <Bone className="h-14 w-full rounded-xl" />
          <Bone className="h-9 w-full" />
        </Card>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Bone className="h-7 w-64" />
          <Bone className="h-3.5 w-24" />
        </div>
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-5">
          {Array.from({ length: 5 }, (_, i) => (
            <Card key={i} className="flex items-center justify-between p-3">
              <Bone className="h-6 w-16 rounded-full" />
              <Bone className="h-6 w-6" />
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Bone className="h-7 w-52" />
          <Bone className="h-3.5 w-24" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Card key={i} className="space-y-2 p-4">
              <div className="flex items-start justify-between gap-2">
                <Bone className="h-6 w-2/3" />
                <Bone className="h-7 w-9" />
              </div>
              <div className="border-line/40 flex justify-between border-t pt-2">
                <Bone className="h-3 w-24" />
                <Bone className="h-3 w-12" />
              </div>
            </Card>
          ))}
        </div>
      </div>

      <Card className="flex flex-col items-center justify-between gap-4 p-6 md:flex-row">
        <div className="w-full space-y-2 md:w-auto">
          <Bone className="h-7 w-64 max-w-full" />
          <Bone className="h-3.5 w-full md:w-96" />
        </div>
        <Bone className="h-10 w-48" />
      </Card>
    </Region>
  )
}

/** Daftar sesi interview: 3 kartu statistik, judul, lalu grid 2 kolom kartu sesi (lencana, judul, tanggal, kotak durasi+skor, footer). */
export function InterviewListSkeleton({ count = 4 }: { count?: number }) {
  return (
    <Region label="Memuat riwayat latihan" className="space-y-8">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Card key={i} className={cn("flex flex-col items-center gap-2 p-4", i === 2 && "col-span-2 sm:col-span-1")}>
            <Bone className="h-3 w-24" />
            <Bone className="h-9 w-16" />
          </Card>
        ))}
      </div>
      <div className="space-y-4">
        <Bone className="h-8 w-60" />
        <div className="grid gap-5 md:grid-cols-2">
          {Array.from({ length: count }, (_, i) => (
            <Card key={i} className="flex flex-col gap-4 p-5">
              <div className="flex items-center justify-between gap-2">
                <Bone className="h-6 w-28" />
                <Bone className="h-5 w-20 rounded-full" />
              </div>
              <div className="space-y-2">
                <Bone className="h-7 w-4/5" />
                <Bone className="h-3 w-32" />
              </div>
              <Bone className="h-12 w-full rounded-xl" />
              <div className="border-line/60 flex items-center justify-between border-t pt-3">
                <Bone className="h-8 w-20" />
                <Bone className="h-8 w-36" />
              </div>
            </Card>
          ))}
        </div>
      </div>
    </Region>
  )
}

/** Hasil interview: lencana, judul, kartu skor, dua sticky, daftar review. */
export function InterviewResultSkeleton() {
  return (
    <Region label="Memuat hasil latihan" className="mx-auto max-w-4xl space-y-8 p-4 md:p-8">
      <div className="flex justify-between">
        <Bone className="h-4 w-44" />
        <Bone className="h-8 w-28" />
      </div>
      <div className="space-y-3">
        <Bone className="h-6 w-56 rounded-full" />
        <Bone className="h-12 w-3/4" />
      </div>
      <Card className="flex flex-col items-center gap-6 p-6 sm:flex-row">
        <Bone className="h-44 w-44 shrink-0 rounded-full" />
        <div className="w-full flex-1 space-y-3">
          <Bone className="h-6 w-40 rounded-full" />
          <Bone className="h-9 w-2/3" />
          <Lines widths={["w-full", "w-5/6"]} />
        </div>
      </Card>
      <div className="grid gap-6 md:grid-cols-2">
        {[0, 1].map((c) => (
          <Card key={c} className="space-y-3 p-6">
            <Bone className="h-7 w-48" />
            <Lines widths={["w-full", "w-11/12", "w-4/5"]} />
          </Card>
        ))}
      </div>
    </Region>
  )
}

/** Form sesi interview baru: judul + beberapa kartu pilihan. */
export function InterviewNewSkeleton() {
  return (
    <Region label="Memuat arena interview" className="mx-auto max-w-4xl space-y-6 p-4 md:p-8">
      <div className="space-y-2">
        <Bone className="h-10 w-72" />
        <Bone className="h-5 w-96 max-w-full" />
      </div>
      {[0, 1, 2].map((i) => (
        <Card key={i} className="space-y-4 p-6">
          <Bone className="h-7 w-52" />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((k) => (
              <Bone key={k} className="h-20 rounded-xl" />
            ))}
          </div>
        </Card>
      ))}
    </Region>
  )
}

/** Daftar pilihan CV di form interview. */
export function PickerRowsSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <Region label="Memuat daftar CV" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: rows }, (_, i) => (
        <Card key={i} className="space-y-2 p-4">
          <Bone className="h-5 w-3/4" />
          <Bone className="h-3.5 w-1/3" />
        </Card>
      ))}
    </Region>
  )
}

/** Langkah revisi: judul + editor teks dan preview. */
export function StepReviseSkeleton() {
  return (
    <Region label="Memuat data revisi" className="space-y-6">
      <div className="space-y-2">
        <Bone className="h-9 w-72" />
        <Bone className="h-4 w-full max-w-xl" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {[0, 1].map((c) => (
          <Card key={c} className="space-y-3">
            <Bone className="h-5 w-32" />
            <Bone className="h-56 w-full rounded-xl" />
          </Card>
        ))}
      </div>
      <Bone className="h-11 w-64" />
    </Region>
  )
}
