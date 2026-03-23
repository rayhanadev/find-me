import { and } from "drizzle-orm";
import { db } from "@/lib/db";
import { devices } from "@/lib/db/schema/devices";
import { locations } from "@/lib/db/schema/locations";
import { eq } from "drizzle-orm";
import { getAuthContext } from "@/lib/auth/context";
import { parseQuery } from "@/lib/query/grammar";
import { compileQuery } from "@/lib/query/compiler";
import type { ColumnMeta } from "@/lib/api";

const COLUMNS: ColumnMeta[] = [
  { field: "timestamp", label: "Time", type: "timestamp" },
  { field: "device_name", label: "Device", type: "text" },
  { field: "motion_state", label: "Motion", type: "badge" },
  { field: "latitude", label: "Lat", type: "coordinate" },
  { field: "longitude", label: "Lon", type: "coordinate" },
  { field: "speed", label: "Speed", type: "speed", unit: "m/s" },
  { field: "altitude", label: "Altitude", type: "number", unit: "m" },
  { field: "course", label: "Course", type: "number", unit: "°" },
  { field: "horizontal_accuracy", label: "H. Acc", type: "number", unit: "m" },
];

interface QueryBody {
  query: string;
  limit?: number;
  offset?: number;
}

export async function POST(request: Request) {
  const ctx = await getAuthContext(request);
  if (!ctx) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as QueryBody;
  if (typeof body.query !== "string") {
    return Response.json(
      { error: "query field is required" },
      { status: 400 },
    );
  }

  const parsed = parseQuery(body.query);

  // Override limit if provided in body
  if (body.limit && body.limit > 0) {
    parsed.limit = Math.min(body.limit, 1000);
  }

  // Get user's devices (with names for result enrichment)
  const userDevices = await db
    .select({ id: devices.id, name: devices.name })
    .from(devices)
    .where(eq(devices.userId, ctx.userId));

  const deviceIds = userDevices.map((d) => d.id);
  const deviceNameMap = new Map(
    userDevices.map((d) => [d.id, d.name ?? d.id.slice(0, 8)]),
  );

  if (deviceIds.length === 0) {
    return Response.json({
      results: [],
      count: 0,
      has_more: false,
      parsed: { filters: parsed.filters, errors: parsed.errors },
      columns: COLUMNS,
    });
  }

  // If there are parse errors, still try to compile what we can
  const compiled = compileQuery(parsed, deviceIds);

  const rows = await db
    .select()
    .from(locations)
    .where(and(...compiled.conditions))
    .orderBy(compiled.orderBy)
    .limit(compiled.limit + 1);

  const hasMore = rows.length > compiled.limit;
  const data = hasMore ? rows.slice(0, compiled.limit) : rows;

  const results = data.map((row) => ({
    id: row.id,
    device_id: row.deviceId,
    device_name: deviceNameMap.get(row.deviceId) ?? row.deviceId.slice(0, 8),
    latitude: row.latitude,
    longitude: row.longitude,
    altitude: row.altitude,
    speed: row.speed,
    course: row.course,
    horizontal_accuracy: row.horizontalAccuracy,
    vertical_accuracy: row.verticalAccuracy,
    motion_state: row.motionState,
    timestamp: row.timestamp,
    created_at: row.createdAt,
  }));

  return Response.json({
    results,
    count: results.length,
    has_more: hasMore,
    parsed: { filters: parsed.filters, errors: parsed.errors },
    columns: COLUMNS,
  });
}
