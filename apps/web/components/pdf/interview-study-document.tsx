import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer"

export type InterviewStudyData = {
  title: string
  dateLabel: string
  durationMin: number
  lang: "id" | "en"
  feedback: {
    overallScore: number
    summary: string
    strengths: string[]
    improvements: Array<{ point: string; example: string }>
    questionReviews: Array<{ question: string; answerSummary: string; feedback: string; score: number }>
  }
  transcript: Array<{ role: "interviewer" | "candidate"; text: string }>
}

const COPY = {
  id: {
    kicker: "Materi belajar latihan interview",
    score: "Skor keseluruhan",
    duration: "Durasi",
    minutes: "menit",
    date: "Tanggal latihan",
    summary: "Ringkasan performa",
    strengths: "Yang sudah bagus",
    strengthsHint: "Pertahankan kebiasaan ini di interview sungguhan.",
    improve: "Yang perlu dilatih",
    improveHint: "Baca contoh jawabannya, lalu latih dengan kata-katamu sendiri.",
    example: "Contoh",
    questions: "Review per pertanyaan",
    answer: "Jawabanmu",
    advice: "Evaluasi dan saran",
    transcript: "Lampiran: transkrip percakapan",
    interviewer: "Pewawancara",
    you: "Kamu",
    footer: "Dibuat dengan Dilirik",
    page: "Halaman",
    checklist: "Ringkasan latihan berikutnya",
    checklistHint: "Centang satu per satu sebelum sesi latihan berikutnya.",
  },
  en: {
    kicker: "Mock interview study sheet",
    score: "Overall score",
    duration: "Duration",
    minutes: "min",
    date: "Practice date",
    summary: "Performance summary",
    strengths: "What went well",
    strengthsHint: "Keep these habits in the real interview.",
    improve: "What to practice",
    improveHint: "Read the example answer, then rehearse it in your own words.",
    example: "Example",
    questions: "Question-by-question review",
    answer: "Your answer",
    advice: "Evaluation and advice",
    transcript: "Appendix: conversation transcript",
    interviewer: "Interviewer",
    you: "You",
    footer: "Made with Dilirik",
    page: "Page",
    checklist: "Next practice checklist",
    checklistHint: "Tick these off before your next practice session.",
  },
} as const

/** Helvetica bawaan PDF hanya mengenal WinAnsi: buang emoji dan simbol di luar itu agar tidak jadi karakter rusak. */
function clean(text: string): string {
  return text
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[—–]/g, "-")
    .replace(/\s+/g, " ")
    .replace(/[^ -~¡-ÿ]/g, "")
    .trim()
}

function scoreColor(score: number): string {
  if (score >= 75) return "#2f7d4a"
  if (score >= 60) return "#a87a12"
  return "#b3402f"
}

const INK = "#26241f"
const MUTED = "#6b665a"
const LINE = "#d8d3c6"
const PAPER = "#faf7ef"

const s = StyleSheet.create({
  page: {
    fontFamily: "Helvetica",
    fontSize: 10.5,
    color: INK,
    lineHeight: 1.55,
    paddingTop: 48,
    paddingBottom: 60,
    paddingHorizontal: 50,
  },
  kicker: { fontSize: 9, color: MUTED, letterSpacing: 1, textTransform: "uppercase", marginBottom: 6 },
  title: { fontFamily: "Helvetica-Bold", fontSize: 22, lineHeight: 1.25, marginBottom: 14 },
  metaRow: { flexDirection: "row", marginBottom: 18 },
  scoreBox: {
    width: 96,
    paddingVertical: 12,
    alignItems: "center",
    borderWidth: 2,
    borderRadius: 8,
    marginRight: 16,
  },
  scoreNum: { fontFamily: "Helvetica-Bold", fontSize: 34, lineHeight: 1 },
  scoreOf: { fontSize: 9, color: MUTED, marginTop: 2 },
  metaCol: { flex: 1, justifyContent: "center" },
  metaLine: { fontSize: 10, color: MUTED, marginBottom: 3 },
  metaStrong: { fontFamily: "Helvetica-Bold", color: INK },
  h2: {
    fontFamily: "Helvetica-Bold",
    fontSize: 14,
    marginTop: 18,
    marginBottom: 3,
  },
  hint: { fontSize: 9.5, color: MUTED, marginBottom: 8 },
  summaryBox: {
    backgroundColor: PAPER,
    borderWidth: 1,
    borderColor: LINE,
    borderRadius: 6,
    padding: 12,
  },
  bulletRow: { flexDirection: "row", marginBottom: 5 },
  bullet: { width: 14, fontFamily: "Helvetica-Bold" },
  bulletText: { flex: 1 },
  improveItem: { marginBottom: 10 },
  improveHead: { fontFamily: "Helvetica-Bold", marginBottom: 3 },
  exampleBox: {
    backgroundColor: PAPER,
    borderLeftWidth: 3,
    borderLeftColor: "#d9a521",
    paddingVertical: 6,
    paddingHorizontal: 10,
    fontSize: 10,
  },
  exampleLabel: { fontFamily: "Helvetica-Bold", fontSize: 8.5, color: MUTED, textTransform: "uppercase", marginBottom: 2 },
  qCard: {
    borderWidth: 1,
    borderColor: LINE,
    borderRadius: 6,
    padding: 12,
    marginBottom: 12,
  },
  qHead: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  qTitle: { flex: 1, fontFamily: "Helvetica-Bold", fontSize: 11.5, lineHeight: 1.35, paddingRight: 10 },
  qScore: { fontFamily: "Helvetica-Bold", fontSize: 16 },
  label: { fontFamily: "Helvetica-Bold", fontSize: 8.5, color: MUTED, textTransform: "uppercase", marginBottom: 2, marginTop: 6 },
  checkRow: { flexDirection: "row", marginBottom: 5 },
  checkBox: { width: 9, height: 9, borderWidth: 1, borderColor: INK, marginRight: 8, marginTop: 3 },
  chatRow: { marginBottom: 7 },
  chatWho: { fontFamily: "Helvetica-Bold", fontSize: 8.5, color: MUTED, textTransform: "uppercase" },
  chatText: { fontSize: 10 },
  footer: {
    position: "absolute",
    bottom: 26,
    left: 50,
    right: 50,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 8,
    color: "#a39d8f",
  },
})

function Bullets({ items, mark = "-" }: { items: string[]; mark?: string }) {
  return (
    <View>
      {items.map((t, i) => (
        <View key={i} style={s.bulletRow} wrap={false}>
          <Text style={s.bullet}>{mark}</Text>
          <Text style={s.bulletText}>{clean(t)}</Text>
        </View>
      ))}
    </View>
  )
}

/**
 * Lembar belajar hasil latihan interview. Isinya HANYA data yang sudah ada di sesi
 * (skor, ringkasan, kekuatan, area latihan, review per pertanyaan, transkrip). Tidak ada konten karangan baru.
 * Hanya font bawaan PDF (Helvetica), tanpa fetch eksternal.
 */
export function InterviewStudyDocument({ data }: { data: InterviewStudyData }) {
  const c = COPY[data.lang]
  const f = data.feedback
  const color = scoreColor(f.overallScore)

  return (
    <Document title={clean(data.title)} author="Dilirik">
      <Page size="A4" style={s.page}>
        <Text style={s.kicker}>{c.kicker}</Text>
        <Text style={s.title}>{clean(data.title)}</Text>

        <View style={s.metaRow} wrap={false}>
          <View style={[s.scoreBox, { borderColor: color }]}>
            <Text style={[s.scoreNum, { color }]}>{f.overallScore}</Text>
            <Text style={s.scoreOf}>/ 100</Text>
          </View>
          <View style={s.metaCol}>
            <Text style={s.metaLine}>
              {c.date}: <Text style={s.metaStrong}>{data.dateLabel}</Text>
            </Text>
            {data.durationMin > 0 && (
              <Text style={s.metaLine}>
                {c.duration}: <Text style={s.metaStrong}>{data.durationMin} {c.minutes}</Text>
              </Text>
            )}
            <Text style={s.metaLine}>
              {c.score}: <Text style={s.metaStrong}>{f.overallScore}/100</Text>
            </Text>
          </View>
        </View>

        <Text style={s.h2}>{c.summary}</Text>
        <View style={s.summaryBox}>
          <Text>{clean(f.summary)}</Text>
        </View>

        {f.strengths.length > 0 && (
          <View>
            <Text style={s.h2}>{c.strengths}</Text>
            <Text style={s.hint}>{c.strengthsHint}</Text>
            <Bullets items={f.strengths} mark="+" />
          </View>
        )}

        {f.improvements.length > 0 && (
          <View>
            <Text style={s.h2}>{c.improve}</Text>
            <Text style={s.hint}>{c.improveHint}</Text>
            {f.improvements.map((imp, i) => (
              <View key={i} style={s.improveItem} wrap={false}>
                <Text style={s.improveHead}>
                  {i + 1}. {clean(imp.point)}
                </Text>
                {imp.example ? (
                  <View style={s.exampleBox}>
                    <Text style={s.exampleLabel}>{c.example}</Text>
                    <Text>{clean(imp.example)}</Text>
                  </View>
                ) : null}
              </View>
            ))}
          </View>
        )}

        {f.questionReviews.length > 0 && (
          <View break>
            <Text style={[s.h2, { marginTop: 0 }]}>{c.questions}</Text>
            {f.questionReviews.map((qr, i) => (
              <View key={i} style={s.qCard} wrap={false}>
                <View style={s.qHead}>
                  <Text style={s.qTitle}>
                    {i + 1}. {clean(qr.question)}
                  </Text>
                  <Text style={[s.qScore, { color: scoreColor(qr.score) }]}>{qr.score}</Text>
                </View>
                <Text style={s.label}>{c.answer}</Text>
                <Text>{clean(qr.answerSummary)}</Text>
                <Text style={s.label}>{c.advice}</Text>
                <Text>{clean(qr.feedback)}</Text>
              </View>
            ))}
          </View>
        )}

        {f.improvements.length > 0 && (
          <View wrap={false}>
            <Text style={s.h2}>{c.checklist}</Text>
            <Text style={s.hint}>{c.checklistHint}</Text>
            {f.improvements.map((imp, i) => (
              <View key={i} style={s.checkRow}>
                <View style={s.checkBox} />
                <Text style={s.bulletText}>{clean(imp.point)}</Text>
              </View>
            ))}
          </View>
        )}

        {data.transcript.length > 0 && (
          <View break>
            <Text style={[s.h2, { marginTop: 0, marginBottom: 10 }]}>{c.transcript}</Text>
            {data.transcript.map((e, i) => (
              <View key={i} style={s.chatRow} wrap={false}>
                <Text style={s.chatWho}>{e.role === "interviewer" ? c.interviewer : c.you}</Text>
                <Text style={s.chatText}>{clean(e.text)}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={s.footer} fixed>
          <Text>{c.footer}</Text>
          <Text render={({ pageNumber, totalPages }) => `${c.page} ${pageNumber}/${totalPages}`} />
        </View>
      </Page>
    </Document>
  )
}
