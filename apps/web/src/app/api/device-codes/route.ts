import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { deviceCodes } from "@/lib/db/schema/device-codes";

function generateCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export async function POST() {
  const session = await getSession();
  if (!session) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const code = generateCode();
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

  await db.insert(deviceCodes).values({
    code,
    userId: session.user.id,
    expiresAt,
  });

  return Response.json({ code, expires_in: 300 }, { status: 201 });
}
