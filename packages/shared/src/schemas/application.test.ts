import { describe, expect, it } from "vitest"
import { createApplicationSchema, updateApplicationSchema } from "./application"

describe("createApplicationSchema", () => {
  it("menerima lowongan tersimpan tanpa CV", () => {
    expect(createApplicationSchema.safeParse({ jobPostingId: "job1" }).success).toBe(true)
  })

  it("menerima lowongan manual (posisi + perusahaan) tanpa CV", () => {
    const r = createApplicationSchema.safeParse({
      job: { jobTitle: "Frontend Developer", company: "PT Contoh" },
      status: "DILAMAR",
    })
    expect(r.success).toBe(true)
  })

  it("menolak jika tidak ada sumber lowongan", () => {
    expect(createApplicationSchema.safeParse({ cvId: "cv1" }).success).toBe(false)
  })

  it("menolak jika lowongan tersimpan dan manual diisi bersamaan", () => {
    const r = createApplicationSchema.safeParse({
      jobPostingId: "job1",
      job: { jobTitle: "Dev", company: "PT" },
    })
    expect(r.success).toBe(false)
  })

  it("menolak lowongan manual tanpa perusahaan atau dengan link tidak valid", () => {
    expect(createApplicationSchema.safeParse({ job: { jobTitle: "Dev", company: "" } }).success).toBe(false)
    expect(
      createApplicationSchema.safeParse({ job: { jobTitle: "Dev", company: "PT", sourceUrl: "bukan-url" } }).success,
    ).toBe(false)
  })

  it("menerima link kosong dari form", () => {
    expect(
      createApplicationSchema.safeParse({ job: { jobTitle: "Dev", company: "PT", sourceUrl: "" } }).success,
    ).toBe(true)
  })
})

describe("updateApplicationSchema", () => {
  it("cvId boleh string (pasang) atau null (lepas)", () => {
    expect(updateApplicationSchema.safeParse({ cvId: "cv1" }).success).toBe(true)
    expect(updateApplicationSchema.safeParse({ cvId: null }).success).toBe(true)
  })
})
