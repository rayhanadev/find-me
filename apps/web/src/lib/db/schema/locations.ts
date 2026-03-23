import { sql } from "drizzle-orm";
import {
  index,
  real,
  sqliteTable,
  text,
  integer,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { devices } from "./devices";

export const locations = sqliteTable(
  "locations",
  {
    id: text("id")
      .primaryKey()
      .default(sql`(lower(hex(randomblob(16))))`),
    deviceId: text("device_id")
      .notNull()
      .references(() => devices.id),
    latitude: real("latitude").notNull(),
    longitude: real("longitude").notNull(),
    altitude: real("altitude"),
    speed: real("speed"),
    course: real("course"),
    horizontalAccuracy: real("horizontal_accuracy"),
    verticalAccuracy: real("vertical_accuracy"),
    motionState: text("motion_state"),
    timestamp: text("timestamp").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
      .notNull(),
  },
  (table) => [
    uniqueIndex("idx_device_timestamp").on(
      table.deviceId,
      table.timestamp,
    ),
    index("idx_timestamp").on(table.timestamp),
  ],
);
