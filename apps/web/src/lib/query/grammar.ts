/**
 * FindMe Query DSL parser.
 *
 * Syntax:
 *   field:value          → equality filter (e.g. motion_state:walking)
 *   field:"quoted val"   → equality with spaces
 *   field > N            → comparison (>, <, >=, <=)
 *   since:duration       → time range start (1h, 2d, 30m, 1w, or ISO date)
 *   until:duration       → time range end
 *   today / yesterday    → convenience time shortcuts
 *   sort:field[:dir]     → ordering (default desc)
 *   limit:N              → result cap
 */

const KNOWN_FIELDS = new Set([
  "latitude",
  "longitude",
  "altitude",
  "speed",
  "course",
  "horizontal_accuracy",
  "vertical_accuracy",
  "motion_state",
  "timestamp",
  "device_id",
  "device_name",
]);

const COMPARISON_OPS = new Set([">", "<", ">=", "<="]);

export type FilterType = "eq" | "gt" | "lt" | "gte" | "lte" | "since" | "until" | "like";

export interface Filter {
  type: FilterType;
  field?: string;
  value: string | number;
}

export interface ParsedQuery {
  filters: Filter[];
  sort?: { field: string; direction: "asc" | "desc" };
  limit: number;
  errors: string[];
}

function parseDuration(raw: string): string | null {
  const match = raw.match(/^(\d+)(s|m|h|d|w)$/);
  if (!match) return null;
  const amount = Number(match[1]);
  const unit = match[2];
  const ms: Record<string, number> = {
    s: 1000,
    m: 60_000,
    h: 3_600_000,
    d: 86_400_000,
    w: 604_800_000,
  };
  return new Date(Date.now() - amount * ms[unit]!).toISOString();
}

function startOfDay(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

function endOfDay(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(23, 59, 59, 999);
  return d.toISOString();
}

function isISODate(s: string): boolean {
  return !Number.isNaN(Date.parse(s)) && /\d{4}-\d{2}/.test(s);
}

/**
 * Tokenize the input string, respecting quoted strings.
 */
function tokenize(input: string): string[] {
  const tokens: string[] = [];
  let i = 0;
  while (i < input.length) {
    // Skip whitespace
    if (input[i] === " " || input[i] === "\t") {
      i++;
      continue;
    }
    // Quoted string
    if (input[i] === '"') {
      let j = i + 1;
      while (j < input.length && input[j] !== '"') j++;
      tokens.push(input.slice(i, j + 1)); // include quotes
      i = j + 1;
      continue;
    }
    // Comparison operators (>=, <=, >, <)
    if (
      (input[i] === ">" || input[i] === "<") &&
      i + 1 < input.length &&
      input[i + 1] === "="
    ) {
      tokens.push(input.slice(i, i + 2));
      i += 2;
      continue;
    }
    if (input[i] === ">" || input[i] === "<") {
      tokens.push(input[i]!);
      i++;
      continue;
    }
    // Regular token (until whitespace or operator)
    let j = i;
    while (
      j < input.length &&
      input[j] !== " " &&
      input[j] !== "\t" &&
      input[j] !== ">" &&
      input[j] !== "<"
    ) {
      // Handle quoted values inside field:value
      if (input[j] === '"') {
        j++;
        while (j < input.length && input[j] !== '"') j++;
        if (j < input.length) j++;
      } else {
        j++;
      }
    }
    tokens.push(input.slice(i, j));
    i = j;
  }
  return tokens;
}

function unquote(s: string): string {
  if (s.startsWith('"') && s.endsWith('"')) return s.slice(1, -1);
  return s;
}

export function parseQuery(input: string): ParsedQuery {
  const result: ParsedQuery = { filters: [], limit: 200, errors: [] };

  const trimmed = input.trim();
  if (!trimmed) return result;

  const tokens = tokenize(trimmed);
  let i = 0;

  while (i < tokens.length) {
    const token = tokens[i]!;

    // Convenience shortcuts
    if (token === "today") {
      result.filters.push({ type: "since", value: startOfDay(0) });
      result.filters.push({ type: "until", value: endOfDay(0) });
      i++;
      continue;
    }
    if (token === "yesterday") {
      result.filters.push({ type: "since", value: startOfDay(1) });
      result.filters.push({ type: "until", value: endOfDay(1) });
      i++;
      continue;
    }
    if (token === "this_week") {
      result.filters.push({ type: "since", value: startOfDay(7) });
      i++;
      continue;
    }

    // field:value syntax
    const colonIdx = token.indexOf(":");
    if (colonIdx > 0) {
      const key = token.slice(0, colonIdx);
      const rawVal = token.slice(colonIdx + 1);
      const val = unquote(rawVal);

      // Special keys
      if (key === "since") {
        const iso = parseDuration(val) ?? (isISODate(val) ? val : null);
        if (iso) {
          result.filters.push({ type: "since", value: iso });
        } else {
          result.errors.push(`Invalid duration or date: "${val}"`);
        }
        i++;
        continue;
      }
      if (key === "until") {
        const iso = parseDuration(val) ?? (isISODate(val) ? val : null);
        if (iso) {
          result.filters.push({ type: "until", value: iso });
        } else {
          result.errors.push(`Invalid duration or date: "${val}"`);
        }
        i++;
        continue;
      }
      if (key === "sort") {
        const parts = val.split(":");
        const field = parts[0]!;
        const dir = parts[1] === "asc" ? "asc" : "desc";
        if (KNOWN_FIELDS.has(field)) {
          result.sort = { field, direction: dir };
        } else {
          result.errors.push(`Unknown sort field: "${field}"`);
        }
        i++;
        continue;
      }
      if (key === "limit") {
        const n = Number(val);
        if (Number.isFinite(n) && n > 0) {
          result.limit = Math.min(n, 1000);
        } else {
          result.errors.push(`Invalid limit: "${val}"`);
        }
        i++;
        continue;
      }

      // Regular field equality
      if (!KNOWN_FIELDS.has(key)) {
        result.errors.push(`Unknown field: "${key}"`);
        i++;
        continue;
      }
      result.filters.push({ type: "eq", field: key, value: val });
      i++;
      continue;
    }

    // field > value comparison syntax
    if (
      KNOWN_FIELDS.has(token) &&
      i + 2 < tokens.length &&
      COMPARISON_OPS.has(tokens[i + 1]!)
    ) {
      const op = tokens[i + 1]!;
      const val = Number(tokens[i + 2]!);
      if (!Number.isFinite(val)) {
        result.errors.push(`Expected number after "${token} ${op}", got "${tokens[i + 2]}"`);
        i += 3;
        continue;
      }
      const typeMap: Record<string, FilterType> = {
        ">": "gt",
        "<": "lt",
        ">=": "gte",
        "<=": "lte",
      };
      result.filters.push({ type: typeMap[op]!, field: token, value: val });
      i += 3;
      continue;
    }

    // Unknown token
    result.errors.push(`Unexpected token: "${token}"`);
    i++;
  }

  // Default sort if none specified
  if (!result.sort) {
    result.sort = { field: "timestamp", direction: "desc" };
  }

  return result;
}
