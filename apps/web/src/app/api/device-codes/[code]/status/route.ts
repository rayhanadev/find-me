import { eq } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { deviceCodes } from "@/lib/db/schema/device-codes";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  const session = await getSession();
  if (!session) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { code } = await params;

  const [record] = await db
    .select()
    .from(deviceCodes)
    .where(eq(deviceCodes.code, code));

  if (!record || record.userId !== session.user.id) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  return Response.json({
    code: record.code,
    claimed: record.claimedAt !== null,
    expired: new Date(record.expiresAt) < new Date(),
  });
}
