import { useEffect, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import AddFarmDialog from "@/components/AddFarmDialog"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { api, errorMessage } from "@/lib/api"
import { formatDate, formatNumber } from "@/lib/format"
import type { Farm } from "@/types"

type FarmsState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; farms: Farm[] }

export default function FarmsPage() {
  const navigate = useNavigate()
  const [crop, setCrop] = useState("all")
  const [crops, setCrops] = useState<string[]>([])
  const [state, setState] = useState<FarmsState>({ status: "loading" })
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    api
      .listFarms(crop === "all" ? undefined : crop)
      .then((farms) => {
        if (cancelled) return
        setState({ status: "ready", farms })
        // Keep every crop we have seen so the filter list does not shrink while filtering.
        setCrops((prev) =>
          [...new Set([...prev, ...farms.map((f) => f.crop.toLowerCase())])].sort(),
        )
      })
      .catch((err) => {
        if (!cancelled) setState({ status: "error", message: errorMessage(err) })
      })
    return () => {
      cancelled = true
    }
  }, [crop, reloadKey])

  function reload() {
    setState({ status: "loading" })
    setReloadKey((k) => k + 1)
  }

  function changeCrop(value: string) {
    if (value === crop) return
    setState({ status: "loading" })
    setCrop(value)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Farms</h1>
          <p className="text-sm text-muted-foreground">
            Select a farm to see its water savings and readings.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={crop} onValueChange={changeCrop}>
            <SelectTrigger className="w-44" aria-label="Filter by crop">
              <SelectValue placeholder="Filter by crop" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All crops</SelectItem>
              {crops.map((c) => (
                <SelectItem key={c} value={c} className="capitalize">
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <AddFarmDialog onCreated={reload} />
        </div>
      </div>

      {state.status === "loading" && (
        <Card>
          <CardContent className="space-y-3 pt-6">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
          </CardContent>
        </Card>
      )}

      {state.status === "error" && (
        <Alert variant="destructive">
          <AlertTitle>Could not load farms</AlertTitle>
          <AlertDescription className="space-y-3">
            <p>{state.message}</p>
            <Button variant="outline" size="sm" onClick={reload}>
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {state.status === "ready" && state.farms.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-4 py-12 text-center text-muted-foreground">
            <p>
              {crop === "all"
                ? "No farms yet."
                : `No farms growing ${crop}. Choose another crop to see more.`}
            </p>
            {crop === "all" && <AddFarmDialog onCreated={reload} />}
          </CardContent>
        </Card>
      )}

      {state.status === "ready" && state.farms.length > 0 && (
        <Card>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Owner</TableHead>
                  <TableHead>Crop</TableHead>
                  <TableHead className="text-right">Area (ha)</TableHead>
                  <TableHead>Automation installed</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {state.farms.map((farm) => (
                  <TableRow
                    key={farm.id}
                    className="cursor-pointer"
                    onClick={() => navigate(`/farms/${farm.id}`)}
                  >
                    <TableCell className="font-medium">
                      <Link
                        to={`/farms/${farm.id}`}
                        className="underline-offset-4 hover:underline"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {farm.name}
                      </Link>
                    </TableCell>
                    <TableCell>{farm.owner_name}</TableCell>
                    <TableCell className="capitalize">{farm.crop}</TableCell>
                    <TableCell className="text-right">
                      {formatNumber(farm.area_hectares, 2)}
                    </TableCell>
                    <TableCell>{formatDate(farm.automation_installed_on)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  )
}