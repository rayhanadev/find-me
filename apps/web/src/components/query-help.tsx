"use client";

import { Badge } from "@/components/ui/badge";

interface QueryHelpProps {
  onExample: (query: string) => void;
}

const EXAMPLES = [
  { query: "since:1h", label: "Last hour" },
  { query: "today motion_state:walking", label: "Walking today" },
  { query: "since:2h speed > 2 sort:speed:desc", label: "Fast movement" },
  { query: "today motion_state:driving", label: "Driving today" },
  { query: "yesterday limit:50", label: "Yesterday" },
];

const SYNTAX = [
  { syntax: "field:value", desc: "Equality" },
  { syntax: "field > N", desc: "Comparison" },
  { syntax: "since:1h", desc: "After time" },
  { syntax: "until:30m", desc: "Before time" },
  { syntax: "today", desc: "Shortcut" },
  { syntax: "yesterday", desc: "Shortcut" },
  { syntax: "this_week", desc: "Last 7 days" },
  { syntax: "sort:field:desc", desc: "Order" },
  { syntax: "limit:50", desc: "Cap (max 1000)" },
];

const FIELDS = [
  "motion_state", "speed", "altitude", "course",
  "latitude", "longitude", "horizontal_accuracy",
  "device_id", "timestamp",
];

export function QueryHelp({ onExample }: QueryHelpProps) {
  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-3">
      {/* Examples */}
      <section>
        <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Try a query
        </h3>
        <div className="flex flex-col gap-1">
          {EXAMPLES.map((ex) => (
            <button
              key={ex.query}
              onClick={() => onExample(ex.query)}
              className="flex cursor-pointer items-baseline gap-1.5 rounded-lg border border-border bg-muted/40 px-2.5 py-1.5 text-left text-xs transition-[background-color,transform] duration-150 ease-out hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.97]"
            >
              <code className="shrink-0 font-mono text-foreground">{ex.query}</code>
              <span className="truncate text-muted-foreground">{ex.label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Syntax */}
      <section>
        <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Syntax
        </h3>
        <div className="space-y-1">
          {SYNTAX.map((s) => (
            <div key={s.syntax} className="flex items-baseline gap-2 text-xs">
              <code className="shrink-0 rounded bg-muted/60 px-1.5 py-0.5 font-mono text-[11px] text-foreground">{s.syntax}</code>
              <span className="text-muted-foreground">{s.desc}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Fields */}
      <section>
        <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Fields
        </h3>
        <div className="flex flex-wrap gap-1">
          {FIELDS.map((f) => (
            <Badge key={f} variant="outline" className="font-mono text-[11px]">
              {f}
            </Badge>
          ))}
        </div>
      </section>

      <p className="text-[11px] leading-relaxed text-muted-foreground/60">
        <kbd className="rounded border border-border bg-muted/60 px-1 py-0.5 font-mono text-[10px]">Enter</kbd> to run
        {" "}<kbd className="rounded border border-border bg-muted/60 px-1 py-0.5 font-mono text-[10px]">Esc</kbd> to clear
      </p>
    </div>
  );
}
