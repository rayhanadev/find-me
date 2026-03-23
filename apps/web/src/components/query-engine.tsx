"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { executeQuery, type LocationRecord, type ColumnMeta } from "@/lib/api";
import { QueryResults } from "./query-results";
import { QueryHelp } from "./query-help";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface QueryEngineProps {
  onQueryResults: (results: LocationRecord[] | null) => void;
}

interface QueryState {
  results: (LocationRecord & { device_name?: string })[];
  columns: ColumnMeta[];
  count: number;
  hasMore: boolean;
  errors: string[];
}

const QUICK_FILTERS = [
  { label: "1h", query: "since:1h" },
  { label: "Today", query: "today" },
  { label: "Walking", query: "since:1h motion_state:walking" },
  { label: "Driving", query: "since:1h motion_state:driving" },
];

export function QueryEngine({ onQueryResults }: QueryEngineProps) {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<QueryState | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const run = useCallback(
    async (q: string) => {
      const trimmed = q.trim();
      if (!trimmed) { setResult(null); onQueryResults(null); return; }
      setLoading(true);
      try {
        const res = await executeQuery(trimmed);
        setResult({
          results: res.results as (LocationRecord & { device_name?: string })[],
          columns: res.columns,
          count: res.count,
          hasMore: res.has_more,
          errors: res.parsed.errors,
        });
        onQueryResults(res.results);
      } catch {
        setResult({ results: [], columns: [], count: 0, hasMore: false, errors: ["Query failed"] });
        onQueryResults(null);
      } finally {
        setLoading(false);
      }
    },
    [onQueryResults],
  );

  const clear = useCallback(() => {
    setQuery("");
    setResult(null);
    onQueryResults(null);
  }, [onQueryResults]);

  const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); run(query); };

  const handleExample = (q: string) => { setQuery(q); run(q); inputRef.current?.focus(); };

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && document.activeElement === inputRef.current && (result || query)) {
        e.preventDefault();
        clear();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [result, query, clear]);

  return (
    <div className="flex h-full flex-col bg-background">
      {/* Query input */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-2 border-b border-border p-3">
        <div className="relative">
          <Input
            ref={inputRef}
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. since:1h motion_state:walking"
            className="font-mono text-sm"
          />
          {loading && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2">
              <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-muted-foreground/20 border-t-primary" />
            </div>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <Button type="submit" size="sm" disabled={loading} className="flex-1">Run</Button>
          {result && (
            <Button type="button" variant="outline" size="sm" onClick={clear} className="flex-1">Clear</Button>
          )}
        </div>
      </form>

      {/* Quick filters */}
      <div className="flex flex-wrap gap-1 border-b border-border px-3 py-1.5">
        {QUICK_FILTERS.map((f) => (
          <Button key={f.query} variant="ghost" size="xs" onClick={() => handleExample(f.query)}>
            {f.label}
          </Button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {result ? (
          <QueryResults
            results={result.results}
            columns={result.columns}
            count={result.count}
            hasMore={result.hasMore}
            errors={result.errors}
          />
        ) : (
          <QueryHelp onExample={handleExample} />
        )}
      </div>
    </div>
  );
}
