import { describe, expect, it } from "vitest"
import { letterTokens, sampleLetters } from "@/components/landing/cover-letter-demo"
import { interviewTurns, nextTalkStep } from "@/components/landing/interview-demo"
import { sampleRequirements, sampleScore, scoreAfter, scoreBefore } from "@/components/landing/sample"
import { faqItems } from "@/lib/seo/faq"
import { faqJsonLd } from "@/lib/seo/jsonld"

describe("skor contoh di landing", () => {
  it("memakai bobot wajib 3 dan nilai tambah 1", () => {
    expect(scoreBefore).toBe(54)
    expect(scoreAfter).toBe(77)
    expect(sampleScore(new Set(sampleRequirements.map((r) => r.id))).score).toBe(100)
    expect(sampleScore(new Set()).score).toBe(0)
  })
})

describe("FAQ landing", () => {
  it("sama persis dengan structured data", () => {
    const entities = faqJsonLd().mainEntity as Array<{ name: string; acceptedAnswer: { text: string } }>
    expect(entities.map((e) => ({ q: e.name, a: e.acceptedAnswer.text }))).toEqual(faqItems)
  })
})

describe("demo surat lamaran", () => {
  it("mengetik surat sampai utuh tanpa merusak baris baru", () => {
    for (const letter of Object.values(sampleLetters)) expect(letterTokens(letter).join("")).toBe(letter)
  })
})

describe("demo interview", () => {
  it("memutar semua giliran sampai umpan balik, lalu mulai lagi", () => {
    const visited = new Set<number>()
    let position = { turn: 0, words: 0 }
    let guard = 0
    do {
      visited.add(position.turn)
      position = nextTalkStep(position).position
    } while ((position.turn || position.words) && ++guard < 500)
    expect([...visited]).toEqual([...interviewTurns.keys(), interviewTurns.length])
  })
})
