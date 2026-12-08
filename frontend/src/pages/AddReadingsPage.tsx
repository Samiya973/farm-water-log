import { useEffect, useState } from "react"
import { Link, useParams } from "react-router-dom"
import CsvUploadCard from "@/components/CsvUploadCard"
import SingleReadingForm from "@/components/SingleReadingForm"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { api, errorMessage } from "@/lib/api"
import type { Farm } from "@/types"

type PageState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; farm: Farm }

export default function AddReadingsPage() {
  const { id } = useParams()
  const farmId = Number(id)
  const validId = Number.isInteger(farmId)
  const [state, setState] = useState<PageState>({ status: "loading" })
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!validId) return
    let cancelled = false
    api
      .getFarm(farmId)
      .then((farm) => {
        if (!cancelled) setState({ status: "ready", farm })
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
    <Link
      to={validId ? `/farms/${farmId}` : "/"}
      className="text-sm text-muted-foreground hover:underline"
    >
      ← {validId ? "Back to farm" : "All farms"}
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
        <Skeleton className="h-9 w-72" />
        <div className="grid gap-6 md:grid-cols-2">
          <Skeleton className="h-72" />
          <Skeleton className="h-72" />
        </div>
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

  return (
    <div className="space-y-6">
      {backLink}
      <div>
        <h1 className="text-2xl font-semibold">Add readings</h1>
        <p className="text-sm text-muted-foreground">for {state.farm.name}</p>
      </div>
      <div className="grid items-start gap-6 md:grid-cols-2">
        <SingleReadingForm farmId={farmId} />
        <CsvUploadCard farmId={farmId} />
      </div>
    </div>
  )
}