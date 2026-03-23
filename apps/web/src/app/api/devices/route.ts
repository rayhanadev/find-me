import { eq } from "drizzle-orm";
import { getAuthContext } from "@/lib/auth/context";
import { db } from "@/lib/db";
import { devices } from "@/lib/db/schema/devices";

export async function GET(request: Request) {
  const ctx = await getAuthContext(request);
  if (!ctx) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const results = await db
    .select()
    .from(devices)
    .where(eq(devices.userId, ctx.userId));

  return Response.json({
    devices: results.map((d) => ({
      id: d.id,
      name: d.name,
      created_at: d.createdAt,
      last_seen_at: d.lastSeenAt,
    })),
  });
}
