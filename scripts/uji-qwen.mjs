// Uji kelayakan Qwen (Alibaba Model Studio, Singapura) untuk Dilirik, dengan contoh berbahasa Indonesia.
// Tidak mengubah kode aplikasi. Kunci dibaca dari environment dan tidak pernah dicetak.
//
//   $env:QWEN_API_KEY = "sk-..."
//   $env:QWEN_WORKSPACE_ID = "..."          # id workspace di console Model Studio (region Singapura)
//   node scripts/uji-qwen.mjs                # uji teks saja
//   node scripts/uji-qwen.mjs jawaban.wav    # plus uji suara (WAV mono 16 kHz, kamu bicara bahasa Indonesia)
//
// Ubah rekaman apa pun jadi WAV yang cocok:
//   ffmpeg -i rekaman.m4a -ac 1 -ar 16000 -c:a pcm_s16le jawaban.wav
import { readFileSync, writeFileSync, readdirSync } from "node:fs"
import { createRequire } from "node:module"
import { join } from "node:path"

const key = process.env.QWEN_API_KEY
const workspace = process.env.QWEN_WORKSPACE_ID
if (!key || !workspace) {
  console.error("Set QWEN_API_KEY dan QWEN_WORKSPACE_ID dulu (lihat komentar di atas file).")
  process.exit(1)
}
const textModel = process.env.QWEN_TEXT_MODEL ?? "qwen3.8-flash"
const voiceModel = process.env.QWEN_VOICE_MODEL ?? "qwen3.8-omni-flash-realtime"
const voice = process.env.QWEN_VOICE ?? "Rizky"
const host = `${workspace}.ap-southeast-1.maas.aliyuncs.com`
const PRICE = { textIn: 0.15, textOut: 0.47, vTextIn: 0.23, vAudioIn: 0.93, vTextOut: 0.7, vAudioOut: 1.87 } // USD / 1 juta token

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
  const res = await fetch(`https://${host}/compatible-mode/v1/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
    body: JSON.stringify({ model: textModel, messages, temperature: 0, ...extra }),
  })
  const body = await res.json()
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${JSON.stringify(body).slice(0, 300)}`)
  const u = body.usage ?? {}
  return {
    text: body.choices[0].message.content,
    ms: Date.now() - t0,
    usd: ((u.prompt_tokens ?? 0) * PRICE.textIn + (u.completion_tokens ?? 0) * PRICE.textOut) / 1e6,
    tokens: `${u.prompt_tokens}/${u.completion_tokens}`,
  }
}

const rows = []
const report = (name, ok, note) => {
  rows.push({ name, ok })
  console.log(`${ok ? "LULUS " : "GAGAL "} ${name}${note ? `: ${note}` : ""}`)
}

// 1. JSON mengikuti skema, bentuk yang sama dengan semanticScoreSchema di packages/shared.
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
  const id = /\b(yang|dan|dengan|untuk|tidak|karena)\b/i.test(out.reasoning)
  report("Penjelasan berbahasa Indonesia", id, out.reasoning.slice(0, 140))
}

// 2. Surat lamaran: bahasa, dan angka yang tidak ada di sumber.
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

// 3. Suara: kirim WAV 16 kHz mono, tangkap jawaban pewawancara.
function bacaWav(path) {
  const b = readFileSync(path)
  if (b.toString("ascii", 0, 4) !== "RIFF") throw new Error("Bukan file WAV")
  const ch = b.readUInt16LE(22), rate = b.readUInt32LE(24), bits = b.readUInt16LE(34)
  if (ch !== 1 || rate !== 16000 || bits !== 16) {
    throw new Error(`WAV harus mono 16 kHz 16-bit (ini ${ch} ch, ${rate} Hz, ${bits} bit). Ubah dengan ffmpeg, lihat komentar di atas.`)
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
  const pcm = bacaWav(wavPath)
  const WebSocket = cariWs()
  await new Promise((resolve) => {
    const t0 = Date.now()
    const audio = []
    let transkripPewawancara = "", transkripKamu = "", firstAudioMs = null, selesai = false
    const ws = new WebSocket(`wss://${host}/api-ws/v1/realtime?model=${voiceModel}`, {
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
    ws.on("open", () => {
      kirim({
        type: "session.update",
        session: {
          modalities: ["text", "audio"],
          instructions:
            "Kamu pewawancara kerja untuk posisi Content Marketing Specialist. Bicara bahasa Indonesia yang natural. Tanggapi singkat jawaban kandidat, lalu ajukan satu pertanyaan lanjutan.",
          audio: { output: { voice } },
          input_audio_transcription: { model: "qwen3-asr-flash-realtime" },
          turn_detection: { type: "server_vad" },
        },
      })
    })
    ws.on("message", async (raw) => {
      const e = JSON.parse(raw.toString())
      if (e.type === "session.updated" && !ws.dikirim) {
        ws.dikirim = true
        for (let i = 0; i < pcm.length; i += 3200) {
          kirim({ type: "input_audio_buffer.append", audio: pcm.subarray(i, i + 3200).toString("base64") })
          await new Promise((r) => setTimeout(r, 100))
        }
        const hening = Buffer.alloc(3200 * 20) // 2 detik hening supaya VAD menutup giliran
        for (let i = 0; i < hening.length; i += 3200) {
          kirim({ type: "input_audio_buffer.append", audio: hening.subarray(i, i + 3200).toString("base64") })
          await new Promise((r) => setTimeout(r, 100))
        }
      }
      if (e.type === "response.audio.delta") {
        firstAudioMs ??= Date.now() - t0
        audio.push(Buffer.from(e.delta, "base64"))
      }
      if (e.type === "response.audio_transcript.delta") transkripPewawancara += e.delta
      if (e.type === "conversation.item.input_audio_transcription.completed") transkripKamu = e.transcript
      if (e.type === "error") akhir(false, JSON.stringify(e.error))
      if (e.type === "response.done") {
        clearTimeout(batas)
        const pcmOut = Buffer.concat(audio)
        const h = Buffer.alloc(44)
        h.write("RIFF", 0); h.writeUInt32LE(36 + pcmOut.length, 4); h.write("WAVEfmt ", 8)
        h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(24000, 24)
        h.writeUInt32LE(48000, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write("data", 36); h.writeUInt32LE(pcmOut.length, 40)
        const file = "jawaban-pewawancara.wav"
        writeFileSync(file, Buffer.concat([h, pcmOut]))
        const u = e.response?.usage ?? {}
        const d = (k) => u[k] ?? {}
        const usd =
          ((d("input_tokens_details").text_tokens ?? 0) * PRICE.vTextIn +
            (d("input_tokens_details").audio_tokens ?? 0) * PRICE.vAudioIn +
            (d("output_tokens_details").text_tokens ?? 0) * PRICE.vTextOut +
            (d("output_tokens_details").audio_tokens ?? 0) * PRICE.vAudioOut) / 1e6
        console.log(`\nKamu (hasil ASR): ${transkripKamu || "(kosong)"}`)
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
  const wav = process.argv[2]
  if (wav) await ujiSuara(wav)
  else console.log("Uji suara dilewati (beri jalur WAV sebagai argumen untuk mengujinya).")
} catch (e) {
  console.error("Galat:", e.message)
  process.exitCode = 1
}
const gagal = rows.filter((r) => !r.ok).length
console.log(`\n${rows.length - gagal}/${rows.length} lulus. Lulus otomatis belum berarti bagus: baca surat dan dengarkan suaranya sendiri.`)
