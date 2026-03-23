import { eq, and } from "drizzle-orm";
import { getAuthContext } from "@/lib/auth/context";
import { db } from "@/lib/db";
import { devices } from "@/lib/db/schema/devices";
import { deviceTokens } from "@/lib/db/schema/device-tokens";

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const ctx = await getAuthContext(request);
  if (!ctx) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  // Verify the device belongs to this user
  const [device] = await db
    .select()
    .from(devices)
    .where(and(eq(devices.id, id), eq(devices.userId, ctx.userId)));

  if (!device) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  // Delete device tokens first (FK constraint)
  await db
    .delete(deviceTokens)
    .where(eq(deviceTokens.deviceId, id));

  // Delete the device
  await db.delete(devices).where(eq(devices.id, id));

  return Response.json({ deleted: true });
}
