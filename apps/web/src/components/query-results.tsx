"use client";

import { useCallback } from "react";
import type { ColumnMeta, LocationRecord } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { timeAgo } from "@/lib/format";

interface QueryResultsProps {
  results: (LocationRecord & { device_name?: string })[];
  columns: ColumnMeta[];
  count: number;
  hasMore: boolean;
  errors: string[];
}

export function QueryResults({ results, columns, count, hasMore, errors }: QueryResultsProps) {
  const exportCsv = useCallback(() => {
    if (results.length === 0) return;
    const fields = columns.map((c) => c.field);
    const header = columns.map((c) => c.label).join(",");
    const rows = results.map((row) => {
      const r = row as unknown as Record<string, unknown>;
      return fields.map((f) => {
        const v = r[f];
        if (v == null) return "";
        const s = String(v);
        return s.includes(",") || s.includes('"') || s.includes("\n")
          ? `"${s.replace(/"/g, '""')}"`
          : s;
      }).join(",");
    });
    const csv = [header, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `findme-${new Date().toISOString().slice(0, 19).replace(/:/g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [results, columns]);

  return (
    <div className="flex h-full flex-col">
      {errors.length > 0 && (
        <div className="border-b border-destructive/20 bg-destructive/5 px-3 py-2 text-xs text-destructive">
          {errors.map((e, i) => <div key={i}>{e}</div>)}
        </div>
      )}

      {/* Status bar */}
      <div className="flex items-center gap-2 border-b border-border px-3 py-1.5 text-xs text-muted-foreground">
        <span className="tabular-nums font-medium">
          {count} result{count !== 1 ? "s" : ""}
        </span>
        {hasMore && (
          <span className="text-[10px] text-muted-foreground/60">
            (use <code className="font-mono">limit:N</code>)
          </span>
        )}
        <div className="ml-auto flex items-center gap-1.5">
          {count > 0 && (
            <>
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-amber-500" />
              <Button variant="ghost" size="xs" onClick={exportCsv}>
                CSV
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Results as compact cards */}
      {results.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-1.5 px-3 text-center text-muted-foreground">
          <p className="text-sm">No matching locations</p>
          <p className="text-xs text-muted-foreground/50">Try a different time range or filter</p>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto">
          {results.map((row) => (
            <ResultCard key={row.id} row={row} />
          ))}
        </div>
      )}
    </div>
  );
}

function ResultCard({ row }: { row: LocationRecord & { device_name?: string } }) {
  const motion = row.motion_state ?? "unknown";

  return (
    <div className="border-b border-border px-3 py-2 text-xs">
      {/* Top line: device + time + motion */}
      <div className="flex items-center gap-1.5">
        {row.device_name && (
          <span className="font-medium text-foreground">{row.device_name}</span>
        )}
        <MotionBadge state={motion} />
        <span className="ml-auto font-mono text-muted-foreground" title={row.timestamp}>
          {timeAgo(row.timestamp)}
        </span>
      </div>
      {/* Bottom line: coordinates + speed */}
      <div className="mt-1 flex items-baseline gap-3 font-mono tabular-nums text-muted-foreground/70">
        <span>{row.latitude.toFixed(5)}, {row.longitude.toFixed(5)}</span>
        {row.speed != null && <span>{row.speed.toFixed(1)} m/s</span>}
        {row.altitude != null && <span>{row.altitude.toFixed(0)}m</span>}
      </div>
    </div>
  );
}

const MOTION_VARIANTS: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  walking: "default",
  running: "destructive",
  driving: "secondary",
  stationary: "outline",
  unknown: "outline",
};

function MotionBadge({ state }: { state: string }) {
  return <Badge variant={MOTION_VARIANTS[state] ?? "outline"}>{state}</Badge>;
}
