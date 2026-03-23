import { and, desc, asc, gt, lt, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { devices } from "@/lib/db/schema/devices";
import { locations } from "@/lib/db/schema/locations";
import { getAuthContext } from "@/lib/auth/context";

interface LocationPointInput {
  latitude: number;
  longitude: number;
  altitude: number | null;
  speed: number | null;
  course: number | null;
  horizontal_accuracy: number | null;
  vertical_accuracy: number | null;
  timestamp: string;
  motion_state: string | null;
}

interface LocationBatchRequest {
  device_id: string;
  batch: LocationPointInput[];
}

export async function POST(request: Request) {
  const ctx = await getAuthContext(request);
  if (!ctx) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as LocationBatchRequest;

  if (!body.device_id || !body.batch?.length) {
    return Response.json(
      {
        error: "Validation failed",
        details: "device_id and non-empty batch are required",
      },
      { status: 400 },
    );
  }

  // For device token auth, validate the device_id matches
  if (ctx.type === "device" && ctx.deviceId !== body.device_id) {
    return Response.json(
      { error: "Device ID mismatch" },
      { status: 403 },
    );
  }

  // Upsert device
  await db
    .insert(devices)
    .values({
      id: body.device_id,
      userId: ctx.userId,
      lastSeenAt: new Date(),
    })
    .onConflictDoUpdate({
      target: devices.id,
      set: { lastSeenAt: new Date() },
    });

  // Insert locations, ignoring duplicates
  let accepted = 0;
  for (const point of body.batch) {
    try {
      await db.insert(locations).values({
        deviceId: body.device_id,
        latitude: point.latitude,
        longitude: point.longitude,
        altitude: point.altitude,
        speed: point.speed,
        course: point.course,
        horizontalAccuracy: point.horizontal_accuracy,
        verticalAccuracy: point.vertical_accuracy,
        motionState: point.motion_state,
        timestamp: point.timestamp,
      });
      accepted++;
    } catch (e: unknown) {
      if (
        e instanceof Error &&
        e.message.includes("UNIQUE constraint")
      ) {
        continue;
      }
      throw e;
    }
  }

  return Response.json({ accepted }, { status: 201 });
}

export async function GET(request: Request) {
  const ctx = await getAuthContext(request);
  if (!ctx) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const since = url.searchParams.get("since");
  const until = url.searchParams.get("until");
  const limitParam = url.searchParams.get("limit");
  const orderParam = url.searchParams.get("order") ?? "desc";
  const deviceId = url.searchParams.get("device_id");

  const limit = Math.min(Math.max(Number(limitParam) || 200, 1), 1000);
  const orderFn = orderParam === "asc" ? asc : desc;

  // Get user's device IDs
  const userDevices = await db
    .select({ id: devices.id })
    .from(devices)
    .where(eq(devices.userId, ctx.userId));
  const deviceIds = userDevices.map((d) => d.id);

  if (deviceIds.length === 0) {
    return Response.json({ locations: [], count: 0, has_more: false });
  }

  const conditions = [inArray(locations.deviceId, deviceIds)];
  if (since) conditions.push(gt(locations.timestamp, since));
  if (until) conditions.push(lt(locations.timestamp, until));
  if (deviceId) conditions.push(eq(locations.deviceId, deviceId));

  const results = await db
    .select()
    .from(locations)
    .where(and(...conditions))
    .orderBy(orderFn(locations.timestamp))
    .limit(limit + 1);

  const hasMore = results.length > limit;
  const data = hasMore ? results.slice(0, limit) : results;

  return Response.json({
    locations: data.map(formatLocation),
    count: data.length,
    has_more: hasMore,
  });
}

function formatLocation(row: typeof locations.$inferSelect) {
  return {
    id: row.id,
    device_id: row.deviceId,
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
  };
}
