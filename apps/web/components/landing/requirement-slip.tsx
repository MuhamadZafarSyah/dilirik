import { cn } from "@/lib/utils"
import { sampleJobTitle, sampleRequirements, type Requirement } from "./sample"

const verdict: Record<Requirement["status"], string> = {
  match: "ada di CV",
  hidden: "belum kelihatan",
  missing: "belum punya",
}

/** Lowongan contoh yang sudah dipecah jadi syarat. `checked` memunculkan hasil pencocokan. */
export function RequirementSlip({
  checked = "none",
  wide = false,
  className,
}: {
  checked?: "none" | "match" | "all" | "revised"
  /** Versi melebar dan pendek, untuk ditaruh di atas lembar CV tanpa menutupinya. */
  wide?: boolean
  className?: string
}) {
  const groups = [
    { title: "Wajib", items: sampleRequirements.filter((r) => r.kind === "must") },
    { title: "Nilai tambah", items: sampleRequirements.filter((r) => r.kind === "nice") },
  ]
  return (
    <div
      className={cn("rounded-sm border border-ink/15 bg-[#fdf0bf] p-5 text-sm text-[#2a241d] shadow-paper", className)}
    >
      <p className="text-base leading-tight font-extrabold">{sampleJobTitle}</p>
      <div className={cn(wide && "grid grid-cols-2 gap-x-4 sm:grid-cols-[2fr_1fr]")}>
        {groups.map((group) => (
          <div key={group.title} className={wide ? "mt-2" : "mt-3"}>
            <p className="font-semibold text-[#2a241d]/75">{group.title}</p>
            <ul className={cn("mt-1", wide ? "grid gap-x-4 gap-y-1 sm:grid-cols-2" : "space-y-1.5")}>
              {group.items.map((item) => {
                // Setelah kalimatnya ditulis ulang, gap penyajian ikut terpenuhi.
                const status = checked === "revised" && item.status === "hidden" ? "match" : item.status
                const show = checked !== "match" || status === "match"
                return (
                  <li key={item.id}>
                    <span className="block leading-snug font-medium">{item.label}</span>
                    <span
                      className={cn(
                        "scrawl block text-lg leading-none font-bold transition-opacity duration-500",
                        status === "match" ? "text-[#2a241d]" : "text-[#b3361f]",
                        checked === "none" && "hidden",
                        show ? "opacity-100" : "opacity-0"
                      )}
                    >
                      {verdict[status]}
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </div>
    </div>
  )
}
