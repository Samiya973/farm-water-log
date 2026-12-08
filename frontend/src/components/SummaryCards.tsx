import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { formatNumber } from "@/lib/format"
import type { Summary } from "@/types"
function readingsLabel(n: number): string {
  return `${n} ${n === 1 ? "reading" : "readings"}`
}
function Stat({ title, value, hint }: { title: string; value: string; hint?: string }) {
  return (
    <Card>
      <CardHeader>
        <CardDescription>{title}</CardDescription>
        <CardTitle className="text-2xl">{value}</CardTitle>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </CardHeader>
    </Card>
  )
}

function show(value: number | null, suffix = ""): string {
  return value === null ? "—" : `${formatNumber(value, 2)}${suffix}`
}

export default function SummaryCards({ summary }: { summary: Summary }) {
  const ok = summary.status === "ok"
  return (
    <div className="space-y-4">
      {!ok && (
        <Alert>
          <AlertTitle>Not enough data yet</AlertTitle>
          <AlertDescription>
            The summary needs unflagged readings both before and on or after the automation
            date. This farm has {summary.baseline_readings_count} before and{" "}
            {summary.post_readings_count} after.
          </AlertDescription>
        </Alert>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Stat
          title="Baseline daily use"
          value={show(summary.baseline_daily, " m³")}
          hint={ok ? `${readingsLabel(summary.baseline_readings_count)} before automation` : undefined}
        />
        <Stat
          title="Daily use after automation"
          value={show(summary.post_daily, " m³")}
          hint={ok ? `${readingsLabel(summary.post_readings_count)} since automation` : undefined}
        />
        <Stat title="Reduction" value={show(summary.reduction_percent, "%")} />
        <Stat title="Water saved" value={show(summary.water_saved_m3, " m³")} />
        <Stat
          title="Credits earned"
          value={summary.credits === null ? "—" : String(summary.credits)}
          hint="1 credit = 1,000 m³ saved"
        />
      </div>
    </div>
  )
}