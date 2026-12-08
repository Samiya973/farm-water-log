import { CartesianGrid, Line, LineChart, ReferenceLine, XAxis, YAxis } from "recharts"
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { formatDate, formatShortDate, monthStartTicks, toTime } from "@/lib/format"
import type { Reading } from "@/types"

const chartConfig = {
  volume: { label: "Daily usage (m³)", color: "#2563eb" },
  flagged: { label: "Flagged reading", color: "var(--destructive)" },
} satisfies ChartConfig

export default function ReadingsChart({
  readings,
  automationDate,
}: {
  readings: Reading[]
  automationDate: string
}) {
  const data = readings.map((r) => ({
    t: toTime(r.reading_date),
    date: r.reading_date,
    volume: r.is_flagged ? null : r.volume_m3,
    flagged: r.is_flagged ? r.volume_m3 : null,
  }))

  const automationTime = toTime(automationDate)
  const times = data.map((d) => d.t)
  const min = Math.min(...times, automationTime)
  const max = Math.max(...times, automationTime)

  return (
    <ChartContainer config={chartConfig} className="h-80 w-full">
      <LineChart data={data} margin={{ top: 24, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="t"
          type="number"
          scale="time"
          domain={[min, max]}
          ticks={monthStartTicks(min, max)}
          tickFormatter={formatShortDate}
          tickLine={false}
          axisLine={false}
        />
        <YAxis width={48} domain={[0, "auto"]} tickLine={false} axisLine={false} />
        <ChartTooltip
          content={
            <ChartTooltipContent
              labelFormatter={(_, payload) =>
                payload?.[0] ? formatDate(payload[0].payload.date) : ""
              }
            />
          }
        />
        <ChartLegend content={<ChartLegendContent />} />
        <ReferenceLine
          x={automationTime}
          stroke="var(--foreground)"
          strokeDasharray="4 4"
          label={{ value: "Automation installed", position: "top", fontSize: 12 }}
        />
        <Line
          dataKey="volume"
          type="monotone"
          stroke="var(--color-volume)"
          strokeWidth={2}
          dot={false}
          connectNulls
          isAnimationActive={false}
        />
        <Line
          dataKey="flagged"
          stroke="var(--color-flagged)"
          strokeWidth={0}
          dot={{ r: 5, fill: "var(--color-flagged)", stroke: "var(--color-flagged)" }}
          activeDot={{ r: 6 }}
          isAnimationActive={false}
        />
      </LineChart>
    </ChartContainer>
  )
}