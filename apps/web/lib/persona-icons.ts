import type { IconType } from "react-icons"
import { FiActivity, FiCoffee, FiTarget, FiUser } from "react-icons/fi"
import type { InterviewPersona } from "@dilirik/shared"

/**
 * Ikon per gaya pewawancara, pengganti emoji di INTERVIEW_PERSONA_LABELS:
 * santai = obrolan sambil ngopi, netral = HR biasa, tegas = membidik jawaban,
 * menekan = denyut tekanan.
 */
export const PERSONA_ICONS: Record<InterviewPersona, IconType> = {
  SANTAI: FiCoffee,
  NETRAL: FiUser,
  TEGAS: FiTarget,
  MENEKAN: FiActivity,
}
