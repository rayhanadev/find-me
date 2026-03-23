import { eq } from "drizzle-orm";
import { auth } from ".";
import { db } from "@/lib/db";
import { deviceTokens } from "@/lib/db/schema/device-tokens";

type SessionAuth = { userId: string; deviceId?: undefined; type: "session" };
type DeviceAuth = { userId: string; deviceId: string; type: "device" };
type ApiKeyAuth = { userId: string; deviceId?: undefined; type: "api_key" };
export type AuthContext = SessionAuth | DeviceAuth | ApiKeyAuth;

export async function getAuthContext(
  request: Request,
): Promise<AuthContext | null> {
  const session = await auth.api.getSession({
    headers: request.headers,
  });
  if (session) {
    return { userId: session.user.id, type: "session" };
  }

  const bearer = request.headers
    .get("authorization")
    ?.replace("Bearer ", "");
  if (bearer) {
    // Check device tokens first (iOS app pairing tokens)
    const [deviceToken] = await db
      .select()
      .from(deviceTokens)
      .where(eq(deviceTokens.id, bearer));
    if (deviceToken) {
      return {
        userId: deviceToken.userId,
        deviceId: deviceToken.deviceId,
        type: "device",
      };
    }

    // Check API keys via Better Auth plugin
    const { valid, key } = await auth.api.verifyApiKey({
      body: { key: bearer },
    });
    if (valid && key) {
      return { userId: key.referenceId, type: "api_key" };
    }
  }

  return null;
}
