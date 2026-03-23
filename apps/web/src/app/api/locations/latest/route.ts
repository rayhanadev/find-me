import { desc, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { devices } from "@/lib/db/schema/devices";
import { locations } from "@/lib/db/schema/locations";
import { getAuthContext } from "@/lib/auth/context";

export async function GET(request: Request) {
  const ctx = await getAuthContext(request);
  if (!ctx) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userDevices = await db
    .select({ id: devices.id })
    .from(devices)
    .where(eq(devices.userId, ctx.userId));
  const deviceIds = userDevices.map((d) => d.id);

  if (deviceIds.length === 0) {
    return Response.json({ error: "No locations found" }, { status: 404 });
  }

  const url = new URL(request.url);
  const deviceId = url.searchParams.get("device_id");

  const result = await db
    .select()
    .from(locations)
    .where(
      deviceId
        ? eq(locations.deviceId, deviceId)
        : inArray(locations.deviceId, deviceIds),
    )
    .orderBy(desc(locations.timestamp))
    .limit(1);

  if (result.length === 0) {
    return Response.json({ error: "No locations found" }, { status: 404 });
  }

  return Response.json({
    location: {
      id: result[0]!.id,
      device_id: result[0]!.deviceId,
      latitude: result[0]!.latitude,
      longitude: result[0]!.longitude,
      altitude: result[0]!.altitude,
      speed: result[0]!.speed,
      course: result[0]!.course,
      horizontal_accuracy: result[0]!.horizontalAccuracy,
      vertical_accuracy: result[0]!.verticalAccuracy,
      motion_state: result[0]!.motionState,
      timestamp: result[0]!.timestamp,
      created_at: result[0]!.createdAt,
    },
  });
}
