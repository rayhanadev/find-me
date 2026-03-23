import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { env } from "@/env";

import { accounts } from "./schema/accounts";
import { apikeys } from "./schema/apikeys";
import { devices } from "./schema/devices";
import { deviceCodes } from "./schema/device-codes";
import { deviceTokens } from "./schema/device-tokens";
import { locations } from "./schema/locations";
import { sessions } from "./schema/sessions";
import { users } from "./schema/users";
import { verifications } from "./schema/verifications";
import * as relations from "./schema/relations";

const client = createClient({
  url: env.TURSO_DATABASE_URL,
  authToken: env.TURSO_AUTH_TOKEN,
});

export const schema = {
  accounts,
  apikeys,
  devices,
  deviceCodes,
  deviceTokens,
  locations,
  sessions,
  users,
  verifications,
  ...relations,
};

export const db = drizzle(client, { schema });
