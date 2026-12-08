import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatDate, formatNumber } from "@/lib/format"
import type { Reading } from "@/types"

export default function ReadingsTable({ readings }: { readings: Reading[] }) {
  return (
    <div className="max-h-[28rem] overflow-y-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead className="text-right">Volume (m³)</TableHead>
            <TableHead>Source</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {readings.map((r) => (
            <TableRow
              key={r.id}
              className={r.is_flagged ? "bg-destructive/10 hover:bg-destructive/15" : undefined}
            >
              <TableCell>{formatDate(r.reading_date)}</TableCell>
              <TableCell className="text-right">{formatNumber(r.volume_m3, 2)}</TableCell>
              <TableCell>{r.source === "csv" ? "CSV" : "Manual"}</TableCell>
              <TableCell>
                {r.is_flagged ? (
                  <div className="flex flex-col items-start gap-1">
                    <Badge variant="destructive">Flagged</Badge>
                    <span className="text-xs text-muted-foreground">{r.flag_reason}</span>
                  </div>
                ) : (
                  <span className="text-muted-foreground">OK</span>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}