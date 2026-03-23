import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { deviceCodes } from "@/lib/db/schema/device-codes";
import { devices } from "@/lib/db/schema/devices";
import { deviceTokens } from "@/lib/db/schema/device-tokens";
import { env } from "@/env";

export async function POST(request: Request) {
  const body = (await request.json()) as {
    code: string;
    device_id: string;
    device_name?: string;
  };

  if (!body.code || !body.device_id) {
    return Response.json(
      { error: "code and device_id are required" },
      { status: 400 },
    );
  }

  const [record] = await db
    .select()
    .from(deviceCodes)
    .where(eq(deviceCodes.code, body.code.toUpperCase()));

  if (!record) {
    return Response.json({ error: "Invalid code" }, { status: 404 });
  }

  if (record.claimedAt) {
    return Response.json(
      { error: "Code already claimed" },
      { status: 410 },
    );
  }

  if (new Date(record.expiresAt) < new Date()) {
    return Response.json({ error: "Code expired" }, { status: 410 });
  }

  // Create device
  await db
    .insert(devices)
    .values({
      id: body.device_id,
      userId: record.userId,
      name: body.device_name ?? null,
      lastSeenAt: new Date(),
    })
    .onConflictDoUpdate({
      target: devices.id,
      set: {
        userId: record.userId,
        name: body.device_name ?? undefined,
        lastSeenAt: new Date(),
      },
    });

  // Create device token
  const tokenId = crypto.randomUUID().replace(/-/g, "");
  await db.insert(deviceTokens).values({
    id: tokenId,
    userId: record.userId,
    deviceId: body.device_id,
  });

  // Mark code as claimed
  await db
    .update(deviceCodes)
    .set({ claimedAt: new Date() })
    .where(eq(deviceCodes.id, record.id));

  return Response.json({
    device_token: tokenId,
    server_url: env.NEXT_PUBLIC_APP_URL,
  });
}
