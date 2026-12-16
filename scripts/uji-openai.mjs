// Uji kelayakan OpenAI untuk Dilirik, dengan contoh berbahasa Indonesia. Pasangan dari scripts/uji-qwen.mjs.
// Tidak mengubah kode aplikasi. Kunci dibaca dari environment dan tidak pernah dicetak.
//
//   $env:OPENAI_API_KEY = "sk-..."
//   node scripts/uji-openai.mjs               # teks + suara (jawaban kandidat dikirim sebagai teks, tanpa rekaman)
//   node scripts/uji-openai.mjs jawaban.wav   # suara memakai rekamanmu (WAV mono 24 kHz 16-bit)
//
// Ubah rekaman apa pun jadi WAV yang cocok:
//   ffmpeg -i rekaman.m4a -ac 1 -ar 24000 -c:a pcm_s16le jawaban.wav
//
// Biaya uji ini di bawah satu sen. Akun baru tampaknya tidak mendapat kredit gratis, jadi perlu saldo di console OpenAI.
import { readFileSync, writeFileSync, readdirSync } from "node:fs"
import { createRequire } from "node:module"
import { join } from "node:path"

const key = process.env.OPENAI_API_KEY
if (!key) {
  console.error("Set OPENAI_API_KEY dulu (lihat komentar di atas file).")
  process.exit(1)
}
const textModel = process.env.OPENAI_TEXT_MODEL ?? "gpt-6-luna"
const voiceModel = process.env.OPENAI_VOICE_MODEL ?? "gpt-realtime-2.1-mini"
const voice = process.env.OPENAI_VOICE ?? "marin"
// USD / 1 juta token
const P = { tIn: 0.1, tOut: 0.5, vTextIn: 0.6, vTextInC: 0.06, vTextOut: 2.4, vAudioIn: 10, vAudioInC: 0.3, vAudioOut: 20 }

const cv = {
  fullName: "Nadia Prameswari",
  skills: ["Canva", "CapCut", "Meta Business Suite"],
  experiences: [
    {
      title: "Staf Media Sosial",
      company: "Kedai Lentera",
      period: "2023-2025",
      highlights: [
        "Mengelola akun Instagram dan TikTok, lima posting per minggu.",
        "Menulis caption dan naskah video pendek.",
        "Membuat laporan bulanan dari Meta Business Suite.",
      ],
    },
  ],
}
const job = {
  title: "Content Marketing Specialist",
  must: ["Mengelola media sosial", "Menulis konten", "Analisis performa konten", "SEO"],
  nice: ["Desain grafis"],
}

async function chat(messages, extra = {}) {
  const t0 = Date.now()
  const kirim = async (body) => {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
      body: JSON.stringify(body),
    })
    return { res, body: await res.json() }
  }
  const dasar = { model: textModel, messages, ...extra }
  // reasoning_effort rendah menekan biaya; kalau model menolaknya, ulangi tanpa parameter itu.
  let { res, body } = await kirim({ ...dasar, reasoning_effort: "low" })
  if (res.status === 400 && /reasoning_effort/i.test(JSON.stringify(body))) ({ res, body } = await kirim(dasar))
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${JSON.stringify(body).slice(0, 300)}`)
  const u = body.usage ?? {}
  return {
    text: body.choices[0].message.content,
    ms: Date.now() - t0,
    usd: ((u.prompt_tokens ?? 0) * P.tIn + (u.completion_tokens ?? 0) * P.tOut) / 1e6,
    tokens: `${u.prompt_tokens}/${u.completion_tokens}`,
  }
}

const rows = []
const report = (name, ok, note) => {
  rows.push({ name, ok })
  console.log(`${ok ? "LULUS " : "GAGAL "} ${name}${note ? `: ${note}` : ""}`)
}

async function ujiJson() {
  const schema = {
    type: "object",
    properties: {
      score: { type: "number" },
      reasoning: { type: "string" },
      matchedPairs: {
        type: "array",
        items: {
          type: "object",
          properties: { jobSkill: { type: "string" }, cvEvidence: { type: "string" } },
          required: ["jobSkill", "cvEvidence"],
          additionalProperties: false,
        },
      },
    },
    required: ["score", "reasoning", "matchedPairs"],
    additionalProperties: false,
  }
  const r = await chat(
    [
      {
        role: "system",
        content:
          "Kamu menilai kecocokan CV terhadap lowongan secara semantik, nilai 0-100. Jangan mengarang: hanya pasangkan syarat dengan bukti yang tertulis di CV. Tulis reasoning dalam bahasa Indonesia.",
      },
      { role: "user", content: `CV:\n${JSON.stringify(cv)}\n\nLowongan:\n${JSON.stringify(job)}` },
    ],
    { response_format: { type: "json_schema", json_schema: { name: "semantic", strict: true, schema } } }
  )
  let out
  try {
    out = JSON.parse(r.text)
  } catch {
    return report("JSON sesuai skema", false, "bukan JSON valid")
  }
  const valid = typeof out.score === "number" && out.score >= 0 && out.score <= 100 && Array.isArray(out.matchedPairs)
  report("JSON sesuai skema", valid, `skor ${out.score}, ${r.ms} ms, token ${r.tokens}, $${r.usd.toFixed(5)}`)
  const seo = out.matchedPairs.some((p) => /seo/i.test(p.jobSkill))
  report("Tidak mengarang bukti SEO (CV tidak punya)", !seo, seo ? "SEO dipasangkan padahal tidak ada di CV" : "")
  report("Penjelasan berbahasa Indonesia", /\b(yang|dan|dengan|untuk|tidak|karena)\b/i.test(out.reasoning), out.reasoning.slice(0, 140))
}

async function ujiSurat() {
  const r = await chat([
    {
      role: "system",
      content:
        "Tulis surat lamaran singkat (maksimal 150 kata) dalam bahasa Indonesia yang natural. Hanya gunakan fakta yang ada di CV. Jangan menambah angka, pencapaian, atau keahlian yang tidak tertulis.",
    },
    { role: "user", content: `CV:\n${JSON.stringify(cv)}\n\nLowongan:\n${JSON.stringify(job)}` },
  ])
  const sumber = JSON.stringify([cv, job])
  const angkaBaru = (r.text.match(/\d+[.,]?\d*%?/g) ?? []).filter((n) => !sumber.includes(n))
  report("Surat tanpa angka karangan", angkaBaru.length === 0, angkaBaru.length ? `angka tidak ada di CV: ${angkaBaru.join(", ")}` : "")
  report("Surat berbahasa Indonesia", /\b(yang|dan|dengan|untuk|saya)\b/i.test(r.text), `${r.ms} ms, $${r.usd.toFixed(5)}`)
  console.log("\n--- surat (baca sendiri: apakah terdengar seperti orang Indonesia?) ---\n" + r.text + "\n---\n")
}

function bacaWav(path) {
  const b = readFileSync(path)
  if (b.toString("ascii", 0, 4) !== "RIFF") throw new Error("Bukan file WAV")
  const ch = b.readUInt16LE(22), rate = b.readUInt32LE(24), bits = b.readUInt16LE(34)
  if (ch !== 1 || rate !== 24000 || bits !== 16) {
    throw new Error(`WAV harus mono 24 kHz 16-bit (ini ${ch} ch, ${rate} Hz, ${bits} bit). Ubah dengan ffmpeg, lihat komentar di atas.`)
  }
  let o = 12
  while (o + 8 < b.length) {
    const id = b.toString("ascii", o, o + 4), size = b.readUInt32LE(o + 4)
    if (id === "data") return b.subarray(o + 8, o + 8 + size)
    o += 8 + size + (size % 2)
  }
  throw new Error("Chunk data WAV tidak ditemukan")
}

function cariWs() {
  const dir = join(process.cwd(), "node_modules", ".pnpm")
  const nama = readdirSync(dir).find((d) => d.startsWith("ws@"))
  if (!nama) throw new Error("Paket ws tidak ditemukan; jalankan pnpm install dulu")
  return createRequire(join(dir, nama, "node_modules", "ws", "package.json"))("ws")
}

async function ujiSuara(wavPath) {
  const pcm = wavPath ? bacaWav(wavPath) : null
  const WebSocket = cariWs()
  await new Promise((resolve) => {
    const t0 = Date.now()
    const audio = []
    let transkripPewawancara = "", transkripKamu = "", firstAudioMs = null, selesai = false, mulai = false
    const ws = new WebSocket(`wss://api.openai.com/v1/realtime?model=${voiceModel}`, {
      headers: { Authorization: `Bearer ${key}` },
    })
    const kirim = (o) => ws.send(JSON.stringify(o))
    const akhir = (ok, note) => {
      if (selesai) return
      selesai = true
      report("Suara: pewawancara menjawab", ok, note)
      resolve()
      try { ws.close() } catch {}
    }
    const batas = setTimeout(() => akhir(false, "tidak ada jawaban dalam 60 detik"), 60000)
    ws.on("error", (e) => akhir(false, `koneksi gagal: ${e.message}`))
    ws.on("unexpected-response", (_r, res) => akhir(false, `ditolak HTTP ${res.statusCode}`))
    ws.on("message", async (raw) => {
      const e = JSON.parse(raw.toString())
      if (e.type === "session.created") {
        kirim({
          type: "session.update",
          session: {
            type: "realtime",
            instructions:
              "Kamu pewawancara kerja untuk posisi Content Marketing Specialist. Bicara bahasa Indonesia yang natural. Tanggapi singkat jawaban kandidat, lalu ajukan satu pertanyaan lanjutan.",
            output_modalities: ["audio"],
            audio: {
              input: {
                format: { type: "audio/pcm", rate: 24000 },
                transcription: { model: "gpt-4o-transcribe", language: "id" },
                turn_detection: { type: "server_vad", create_response: true },
              },
              output: { format: { type: "audio/pcm", rate: 24000 }, voice },
            },
          },
        })
      }
      if (e.type === "session.updated" && !mulai) {
        mulai = true
        if (!pcm) {
          kirim({
            type: "conversation.item.create",
            item: {
              type: "message",
              role: "user",
              content: [
                {
                  type: "input_text",
                  text: "Halo, saya Nadia. Saya sudah dua tahun mengelola Instagram dan TikTok di Kedai Lentera, dan tiap bulan membuat laporan dari Meta Business Suite.",
                },
              ],
            },
          })
          kirim({ type: "response.create" })
        } else {
          for (let i = 0; i < pcm.length + 48000 * 2; i += 4800) {
            const potong = i < pcm.length ? pcm.subarray(i, i + 4800) : Buffer.alloc(4800)
            kirim({ type: "input_audio_buffer.append", audio: potong.toString("base64") })
            await new Promise((r) => setTimeout(r, 100))
          }
        }
      }
      if (e.type === "response.output_audio.delta") {
        firstAudioMs ??= Date.now() - t0
        audio.push(Buffer.from(e.delta, "base64"))
      }
      if (e.type === "response.output_audio_transcript.delta") transkripPewawancara += e.delta
      if (e.type === "conversation.item.input_audio_transcription.completed") transkripKamu = e.transcript
      if (e.type === "error") akhir(false, JSON.stringify(e.error))
      if (e.type === "response.done") {
        clearTimeout(batas)
        const pcmOut = Buffer.concat(audio)
        const h = Buffer.alloc(44)
        h.write("RIFF", 0); h.writeUInt32LE(36 + pcmOut.length, 4); h.write("WAVEfmt ", 8)
        h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(24000, 24)
        h.writeUInt32LE(48000, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write("data", 36); h.writeUInt32LE(pcmOut.length, 40)
        const file = "jawaban-pewawancara-openai.wav"
        writeFileSync(file, Buffer.concat([h, pcmOut]))
        const u = e.response?.usage ?? {}
        const inD = u.input_token_details ?? {}, outD = u.output_token_details ?? {}, cD = inD.cached_tokens_details ?? {}
        const aIn = (inD.audio_tokens ?? 0), tIn = (inD.text_tokens ?? 0)
        const usd =
          ((tIn - (cD.text_tokens ?? 0)) * P.vTextIn + (cD.text_tokens ?? 0) * P.vTextInC +
            (aIn - (cD.audio_tokens ?? 0)) * P.vAudioIn + (cD.audio_tokens ?? 0) * P.vAudioInC +
            (outD.text_tokens ?? 0) * P.vTextOut + (outD.audio_tokens ?? 0) * P.vAudioOut) / 1e6
        if (transkripKamu) console.log(`\nKamu (hasil transkripsi): ${transkripKamu}`)
        console.log(`Pewawancara: ${transkripPewawancara || "(kosong)"}`)
        console.log(`Audio jawaban disimpan di ${file}: DENGARKAN, apakah logat dan kelancarannya layak?`)
        console.log(`Token ${JSON.stringify(u)}`)
        akhir(pcmOut.length > 0, `audio pertama ${firstAudioMs} ms, giliran ini $${usd.toFixed(5)}`)
      }
    })
  })
}

try {
  console.log(`Teks: ${textModel} | Suara: ${voiceModel} (suara ${voice})\n`)
  await ujiJson()
  await ujiSurat()
  await ujiSuara(process.argv[2])
} catch (e) {
  console.error("Galat:", e.message)
  process.exitCode = 1
}
const gagal = rows.filter((r) => !r.ok).length
console.log(`\n${rows.length - gagal}/${rows.length} lulus. Lulus otomatis belum berarti bagus: baca surat dan dengarkan suaranya sendiri.`)
