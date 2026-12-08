import { useEffect, useState } from "react"
import { Link, useParams } from "react-router-dom"
import ReadingsChart from "@/components/ReadingsChart"
import ReadingsTable from "@/components/ReadingsTable"
import SummaryCards from "@/components/SummaryCards"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { api, errorMessage } from "@/lib/api"
import { formatDate, formatNumber } from "@/lib/format"
import type { Farm, Reading, Summary } from "@/types"

type DetailState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; farm: Farm; summary: Summary; readings: Reading[] }

export default function FarmDetailPage() {
  const { id } = useParams()
  const farmId = Number(id)
  const validId = Number.isInteger(farmId)
  const [state, setState] = useState<DetailState>({ status: "loading" })
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!validId) return
    let cancelled = false
    Promise.all([api.getFarm(farmId), api.getSummary(farmId), api.listReadings(farmId)])
      .then(([farm, summary, readings]) => {
        if (!cancelled) setState({ status: "ready", farm, summary, readings })
      })
      .catch((err) => {
        if (!cancelled) setState({ status: "error", message: errorMessage(err) })
      })
    return () => {
      cancelled = true
    }
  }, [farmId, validId, reloadKey])

  function reload() {
    setState({ status: "loading" })
    setReloadKey((k) => k + 1)
  }

  const backLink = (
    <Link to="/" className="text-sm text-muted-foreground hover:underline">
      ← All farms
    </Link>
  )

  if (!validId) {
    return (
      <div className="space-y-4">
        {backLink}
        <Alert variant="destructive">
          <AlertTitle>Invalid farm</AlertTitle>
          <AlertDescription>"{id}" is not a valid farm id.</AlertDescription>
        </Alert>
      </div>
    )
  }

  if (state.status === "loading") {
    return (
      <div className="space-y-6">
        {backLink}
        <Skeleton className="h-9 w-64" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-80 w-full" />
      </div>
    )
  }

  if (state.status === "error") {
    return (
      <div className="space-y-4">
        {backLink}
        <Alert variant="destructive">
          <AlertTitle>Could not load this farm</AlertTitle>
          <AlertDescription className="space-y-3">
            <p>{state.message}</p>
            <Button variant="outline" size="sm" onClick={reload}>
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  const { farm, summary, readings } = state

  return (
    <div className="space-y-6">
      {backLink}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{farm.name}</h1>
          <p className="text-sm text-muted-foreground">
            {farm.owner_name} · <span className="capitalize">{farm.crop}</span> ·{" "}
            {formatNumber(farm.area_hectares, 2)} ha ·{" "}
            <span className="capitalize">{farm.irrigation_type}</span> irrigation · Automation
            installed {formatDate(farm.automation_installed_on)}
          </p>
        </div>
        <Button asChild>
          <Link to={`/farms/${farm.id}/readings/new`}>Add readings</Link>
        </Button>
      </div>

      <SummaryCards summary={summary} />

      <Card>
        <CardHeader>
          <CardTitle>Daily water use</CardTitle>
          <CardDescription>
            Cubic metres per day. The dashed line marks when automation was installed.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {readings.length === 0 ? (
            <p className="py-12 text-center text-muted-foreground">
              No readings yet. Add one or upload a CSV to see the chart.
            </p>
          ) : (
            <ReadingsChart readings={readings} automationDate={farm.automation_installed_on} />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Readings</CardTitle>
          <CardDescription>
            {readings.length} {readings.length === 1 ? "reading" : "readings"}. Flagged rows are highlighted and are left out of the summary.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {readings.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">No readings yet.</p>
          ) : (
            <ReadingsTable readings={readings} />
          )}
        </CardContent>
      </Card>
    </div>
  )
}