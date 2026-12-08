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