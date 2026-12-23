// Display formatting. Kenyan conventions: KSh with a non-breaking space, 12-hour times without ":00".

const NBSP = "\u00A0"

/** 1500 → "KSh 1,500" */
export function formatKsh(amount: number): string {
  return `KSh${NBSP}${Math.round(amount).toLocaleString("en-KE")}`
}

/** 45 → "45 min", 60 → "1 hr", 90 → "1 hr 30 min" */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m}${NBSP}min`
  if (m === 0) return `${h}${NBSP}hr`
  return `${h}${NBSP}hr ${m}${NBSP}min`
}

/** "21:00" → "9pm", "08:30" → "8:30am", "12:00" → "12pm", "00:00" → "12am" */
export function formatTime(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(":")
  const h = Number(hStr)
  const m = Number(mStr ?? 0)
  const suffix = h >= 12 ? "pm" : "am"
  const h12 = h % 12 === 0 ? 12 : h % 12
  return m === 0 ? `${h12}${suffix}` : `${h12}:${String(m).padStart(2, "0")}${suffix}`
}

/** "+254712345678" → "+254 712 345 678" (display only; keep raw digits for tel:/wa.me links). */
export function formatPhone(e164: string): string {
  const digits = e164.replace(/\D/g, "")
  if (digits.startsWith("254") && digits.length === 12) {
    return `+254 ${digits.slice(3, 6)} ${digits.slice(6, 9)} ${digits.slice(9)}`
  }
  return e164
}

/** Service price, or an honest "Ask for price" while the shop hasn't confirmed one. */
export function formatPrice(ksh: number | undefined): string {
  return ksh === undefined ? "Ask for price" : formatKsh(ksh)
}

/** "Betty Wanjiru" → "BW", for people without a photo. */
export const initials = (name: string) => {
  const words = name.split(/\s+/).filter(Boolean)
  return [words[0], words.length > 1 ? words.at(-1) : ""].map((w) => [...(w ?? "")][0] ?? "").join("").toUpperCase()
}
