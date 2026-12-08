import type {
  Farm,
  FarmInput,
  Reading,
  ReadingInput,
  Summary,
  UploadResult,
} from "@/types"

const BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000"

export class ApiError extends Error {
  status: number
  fieldErrors: Record<string, string>

  constructor(
    message: string,
    status: number,
    fieldErrors: Record<string, string> = {},
  ) {
    super(message)
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

export function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : "Something went wrong"
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${BASE_URL}${path}`, init)
  } catch {
    throw new ApiError(
      "Cannot reach the server. Check that the backend is running on http://localhost:8000.",
      0,
    )
  }

  if (!res.ok) {
    let message = `Request failed (${res.status})`
    const fieldErrors: Record<string, string> = {}
    try {
      const body = await res.json()
      if (typeof body.detail === "string") message = body.detail
      if (Array.isArray(body.errors)) {
        for (const e of body.errors) {
          if (e.field) fieldErrors[e.field] = e.message
        }
      }
    } catch {
      // The response had no JSON body, so keep the generic message.
    }
    throw new ApiError(message, res.status, fieldErrors)
  }
  return res.json() as Promise<T>
}

function jsonBody(method: string, data: unknown): RequestInit {
  return {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  }
}

export const api = {
  listFarms: (crop?: string) =>
    request<Farm[]>(crop ? `/farms?crop=${encodeURIComponent(crop)}` : "/farms"),
  getFarm: (id: number) => request<Farm>(`/farms/${id}`),
  createFarm: (data: FarmInput) => request<Farm>("/farms", jsonBody("POST", data)),
  listReadings: (farmId: number) => request<Reading[]>(`/farms/${farmId}/readings`),
  addReading: (farmId: number, data: ReadingInput) =>
    request<Reading>(`/farms/${farmId}/readings`, jsonBody("POST", data)),
  uploadReadings: (farmId: number, file: File) => {
    const form = new FormData()
    form.append("file", file)
    return request<UploadResult>(`/farms/${farmId}/readings/upload`, {
      method: "POST",
      body: form,
    })
  },
  getSummary: (farmId: number) => request<Summary>(`/farms/${farmId}/summary`),
}