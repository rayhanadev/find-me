import { relations } from "drizzle-orm";
import { users } from "./users";
import { sessions } from "./sessions";
import { accounts } from "./accounts";
import { apikeys } from "./apikeys";
import { devices } from "./devices";
import { deviceTokens } from "./device-tokens";
import { deviceCodes } from "./device-codes";
import { locations } from "./locations";

export const userRelations = relations(users, ({ many }) => ({
  sessions: many(sessions),
  accounts: many(accounts),
  devices: many(devices),
  deviceTokens: many(deviceTokens),
  deviceCodes: many(deviceCodes),
  apikeys: many(apikeys),
}));

export const sessionRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
}));

export const accountRelations = relations(accounts, ({ one }) => ({
  user: one(users, {
    fields: [accounts.userId],
    references: [users.id],
  }),
}));

export const deviceRelations = relations(devices, ({ one, many }) => ({
  user: one(users, {
    fields: [devices.userId],
    references: [users.id],
  }),
  locations: many(locations),
  tokens: many(deviceTokens),
}));

export const locationRelations = relations(locations, ({ one }) => ({
  device: one(devices, {
    fields: [locations.deviceId],
    references: [devices.id],
  }),
}));

export const deviceTokenRelations = relations(deviceTokens, ({ one }) => ({
  user: one(users, {
    fields: [deviceTokens.userId],
    references: [users.id],
  }),
  device: one(devices, {
    fields: [deviceTokens.deviceId],
    references: [devices.id],
  }),
}));

export const deviceCodeRelations = relations(deviceCodes, ({ one }) => ({
  user: one(users, {
    fields: [deviceCodes.userId],
    references: [users.id],
  }),
}));

export const apikeyRelations = relations(apikeys, ({ one }) => ({
  user: one(users, {
    fields: [apikeys.referenceId],
    references: [users.id],
  }),
}));
