export function formatDate(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}

export function formatNumber(value: number, digits = 1): string {
  return value.toLocaleString("en-IN", { maximumFractionDigits: digits })
}
export function toTime(iso: string): number {
  return new Date(`${iso}T00:00:00`).getTime()
}

export function monthStartTicks(min: number, max: number): number[] {
  const ticks: number[] = []
  const first = new Date(min)
  let cursor = new Date(first.getFullYear(), first.getMonth(), 1)
  while (cursor.getTime() <= max) {
    if (cursor.getTime() >= min) ticks.push(cursor.getTime())
    cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1)
  }
  return ticks
}

export function formatShortDate(time: number): string {
  return new Date(time).toLocaleDateString("en-IN", { day: "numeric", month: "short" })
}
export function todayIso(): string {
  const now = new Date()
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 10)
}