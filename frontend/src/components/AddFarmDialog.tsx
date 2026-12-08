import { useState, type FormEvent, type ReactNode } from "react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { api, ApiError, errorMessage } from "@/lib/api"
import type { IrrigationType } from "@/types"

interface FormValues {
  name: string
  owner_name: string
  area_hectares: string
  crop: string
  irrigation_type: IrrigationType | ""
  automation_installed_on: string
}

type FormErrors = Partial<Record<keyof FormValues, string>>

const EMPTY: FormValues = {
  name: "",
  owner_name: "",
  area_hectares: "",
  crop: "",
  irrigation_type: "",
  automation_installed_on: "",
}

const IRRIGATION_TYPES: IrrigationType[] = ["flood", "drip", "sprinkler"]

function validate(v: FormValues): FormErrors {
  const errors: FormErrors = {}
  if (!v.name.trim()) errors.name = "Farm name is required"
  if (!v.owner_name.trim()) errors.owner_name = "Owner name is required"

  const area = Number(v.area_hectares)
  if (!v.area_hectares.trim()) {
    errors.area_hectares = "Area is required"
  } else if (!Number.isFinite(area) || area <= 0) {
    errors.area_hectares = "Area must be a number greater than 0"
  }

  if (!v.crop.trim()) errors.crop = "Crop is required"
  if (!v.irrigation_type) errors.irrigation_type = "Choose an irrigation type"
  if (!v.automation_installed_on) {
    errors.automation_installed_on = "Automation install date is required"
  }
  return errors
}

function Field({
  label,
  htmlFor,
  error,
  children,
}: {
  label: string
  htmlFor: string
  error?: string
  children: ReactNode
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

export default function AddFarmDialog({ onCreated }: { onCreated: () => void }) {
  const [open, setOpen] = useState(false)
  const [values, setValues] = useState<FormValues>(EMPTY)
  const [errors, setErrors] = useState<FormErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  function handleOpenChange(next: boolean) {
    setOpen(next)
    if (next) {
      setValues(EMPTY)
      setErrors({})
      setFormError(null)
    }
  }

  function set<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setFormError(null)

    const found = validate(values)
    setErrors(found)
    const irrigation = values.irrigation_type
    if (Object.keys(found).length > 0 || irrigation === "") return

    setSubmitting(true)
    try {
      await api.createFarm({
        name: values.name.trim(),
        owner_name: values.owner_name.trim(),
        area_hectares: Number(values.area_hectares),
        crop: values.crop.trim(),
        irrigation_type: irrigation,
        automation_installed_on: values.automation_installed_on,
      })
      setOpen(false)
      onCreated()
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.fieldErrors)
      setFormError(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button>Add farm</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add farm</DialogTitle>
          <DialogDescription>
            Register a farm so you can log its daily water readings.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Field label="Farm name" htmlFor="name" error={errors.name}>
            <Input
              id="name"
              value={values.name}
              onChange={(e) => set("name", e.target.value)}
            />
          </Field>

          <Field label="Owner name" htmlFor="owner_name" error={errors.owner_name}>
            <Input
              id="owner_name"
              value={values.owner_name}
              onChange={(e) => set("owner_name", e.target.value)}
            />
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Area (hectares)" htmlFor="area_hectares" error={errors.area_hectares}>
              <Input
                id="area_hectares"
                type="number"
                step="any"
                min="0"
                value={values.area_hectares}
                onChange={(e) => set("area_hectares", e.target.value)}
              />
            </Field>

            <Field label="Crop" htmlFor="crop" error={errors.crop}>
              <Input
                id="crop"
                placeholder="e.g. wheat"
                value={values.crop}
                onChange={(e) => set("crop", e.target.value)}
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Irrigation type" htmlFor="irrigation_type" error={errors.irrigation_type}>
              <Select
                value={values.irrigation_type}
                onValueChange={(v) => set("irrigation_type", v as IrrigationType)}
              >
                <SelectTrigger id="irrigation_type" className="w-full">
                  <SelectValue placeholder="Choose type" />
                </SelectTrigger>
                <SelectContent>
                  {IRRIGATION_TYPES.map((t) => (
                    <SelectItem key={t} value={t} className="capitalize">
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>

            <Field
              label="Automation installed on"
              htmlFor="automation_installed_on"
              error={errors.automation_installed_on}
            >
              <Input
                id="automation_installed_on"
                type="date"
                value={values.automation_installed_on}
                onChange={(e) => set("automation_installed_on", e.target.value)}
              />
            </Field>
          </div>

          {formError && (
            <Alert variant="destructive">
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}

          <DialogFooter>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving..." : "Save farm"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}