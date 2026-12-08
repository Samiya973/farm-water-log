import { useState, type FormEvent } from "react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { api, ApiError, errorMessage } from "@/lib/api"
import { formatDate, formatNumber, todayIso } from "@/lib/format"
import type { Reading } from "@/types"

type Errors = Partial<Record<"reading_date" | "volume_m3", string>>

export default function SingleReadingForm({ farmId }: { farmId: number }) {
  const [date, setDate] = useState("")
  const [volume, setVolume] = useState("")
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saved, setSaved] = useState<Reading | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setFormError(null)
    setSaved(null)

    const found: Errors = {}
    if (!date) {
      found.reading_date = "Date is required"
    } else if (date > todayIso()) {
      found.reading_date = "Date cannot be in the future"
    }
    const amount = Number(volume)
    if (!volume.trim()) {
      found.volume_m3 = "Volume is required"
    } else if (!Number.isFinite(amount) || amount < 0) {
      found.volume_m3 = "Volume must be a number, 0 or more"
    }
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setSubmitting(true)
    try {
      const reading = await api.addReading(farmId, { reading_date: date, volume_m3: amount })
      setSaved(reading)
      setVolume("")
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.fieldErrors)
      setFormError(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Add a single reading</CardTitle>
        <CardDescription>Enter one day's meter reading in cubic metres.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="reading_date">Date</Label>
            <Input
              id="reading_date"
              type="date"
              max={todayIso()}
              value={date}
              onChange={(e) => {
                setDate(e.target.value)
                setErrors((prev) => ({ ...prev, reading_date: undefined }))
              }}
            />
            {errors.reading_date && (
              <p className="text-sm text-destructive" role="alert">
                {errors.reading_date}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="volume_m3">Volume (m³)</Label>
            <Input
              id="volume_m3"
              type="number"
              step="any"
              min="0"
              value={volume}
              onChange={(e) => {
                setVolume(e.target.value)
                setErrors((prev) => ({ ...prev, volume_m3: undefined }))
              }}
            />
            {errors.volume_m3 && (
              <p className="text-sm text-destructive" role="alert">
                {errors.volume_m3}
              </p>
            )}
          </div>

          {formError && (
            <Alert variant="destructive">
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}

          {saved && (
            <Alert>
              <AlertTitle>Reading saved</AlertTitle>
              <AlertDescription>
                {formatDate(saved.reading_date)}: {formatNumber(saved.volume_m3, 2)} m³.
                {saved.is_flagged &&
                  ` Flagged: ${saved.flag_reason}. It is stored but left out of the summary.`}
              </AlertDescription>
            </Alert>
          )}

          <Button type="submit" disabled={submitting}>
            {submitting ? "Saving..." : "Save reading"}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}