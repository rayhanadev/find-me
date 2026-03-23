import { and, desc, asc, gt, lt, gte, lte, eq, inArray, like, type SQL } from "drizzle-orm";
import { locations } from "@/lib/db/schema/locations";
import type { ParsedQuery, Filter } from "./grammar";

/**
 * Static mapping from DSL field names to Drizzle column references.
 * Only columns in this map can be queried — security by construction.
 */
const COLUMN_MAP = {
  latitude: locations.latitude,
  longitude: locations.longitude,
  altitude: locations.altitude,
  speed: locations.speed,
  course: locations.course,
  horizontal_accuracy: locations.horizontalAccuracy,
  vertical_accuracy: locations.verticalAccuracy,
  motion_state: locations.motionState,
  timestamp: locations.timestamp,
  device_id: locations.deviceId,
} as const;

type FieldName = keyof typeof COLUMN_MAP;

const SORT_MAP = {
  ...COLUMN_MAP,
  created_at: locations.createdAt,
} as const;

function isKnownField(field: string): field is FieldName {
  return field in COLUMN_MAP;
}

export interface CompiledQuery {
  conditions: SQL[];
  orderBy: ReturnType<typeof asc | typeof desc>;
  limit: number;
}

/**
 * Compile a parsed query into Drizzle ORM conditions.
 * Always includes a device ownership filter for security.
 */
export function compileQuery(
  parsed: ParsedQuery,
  userDeviceIds: string[],
): CompiledQuery {
  const conditions: SQL[] = [];

  // Mandatory: only user's devices
  conditions.push(inArray(locations.deviceId, userDeviceIds) as unknown as SQL);

  for (const filter of parsed.filters) {
    const cond = compileFilter(filter);
    if (cond) conditions.push(cond);
  }

  // Sorting
  const sortField = parsed.sort?.field ?? "timestamp";
  const sortDir = parsed.sort?.direction ?? "desc";
  const sortCol = (sortField in SORT_MAP)
    ? SORT_MAP[sortField as keyof typeof SORT_MAP]
    : locations.timestamp;
  const orderBy = sortDir === "asc" ? asc(sortCol) : desc(sortCol);

  return {
    conditions,
    orderBy,
    limit: parsed.limit,
  };
}

function compileFilter(filter: Filter): SQL | null {
  switch (filter.type) {
    case "since":
      return gt(locations.timestamp, String(filter.value)) as unknown as SQL;
    case "until":
      return lt(locations.timestamp, String(filter.value)) as unknown as SQL;
    case "eq": {
      if (!filter.field || !isKnownField(filter.field)) return null;
      const col = COLUMN_MAP[filter.field];
      return eq(col, filter.value as never) as unknown as SQL;
    }
    case "gt": {
      if (!filter.field || !isKnownField(filter.field)) return null;
      const col = COLUMN_MAP[filter.field];
      return gt(col, filter.value as never) as unknown as SQL;
    }
    case "lt": {
      if (!filter.field || !isKnownField(filter.field)) return null;
      const col = COLUMN_MAP[filter.field];
      return lt(col, filter.value as never) as unknown as SQL;
    }
    case "gte": {
      if (!filter.field || !isKnownField(filter.field)) return null;
      const col = COLUMN_MAP[filter.field];
      return gte(col, filter.value as never) as unknown as SQL;
    }
    case "lte": {
      if (!filter.field || !isKnownField(filter.field)) return null;
      const col = COLUMN_MAP[filter.field];
      return lte(col, filter.value as never) as unknown as SQL;
    }
    case "like": {
      if (!filter.field || !isKnownField(filter.field)) return null;
      const col = COLUMN_MAP[filter.field];
      return like(col, `%${filter.value}%`) as unknown as SQL;
    }
    default:
      return null;
  }
}
