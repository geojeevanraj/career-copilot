import { pgTable, uuid, varchar, timestamp, text } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { users } from './users.js';

/**
 * Sessions Table
 * Stores refresh token lineages and metadata for device tracking.
 */
export const sessions = pgTable('sessions', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  familyId: uuid('family_id').notNull(),
  parentTokenId: uuid('parent_token_id'), // Self-reference to previous token in chain
  tokenHash: varchar('token_hash', { length: 64 }).notNull().unique(), // SHA-256 hash of refresh token
  rotatedFrom: varchar('rotated_from', { length: 64 }), // SHA-256 hash of rotated parent token
  deviceName: text('device_name'),
  browser: text('browser'),
  operatingSystem: text('operating_system'),
  createdIp: varchar('created_ip', { length: 45 }),
  lastSeenIp: varchar('last_seen_ip', { length: 45 }),
  expiresAt: timestamp('expires_at', { withTimezone: true, mode: 'date' }).notNull(),
  revokedAt: timestamp('revoked_at', { withTimezone: true, mode: 'date' }),
  lastUsedAt: timestamp('last_used_at', { withTimezone: true, mode: 'date' }),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
});

/**
 * Sessions Relations
 * Links each session back to its parent user.
 */
export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
}));

export type Session = typeof sessions.$inferSelect;
export type NewSession = typeof sessions.$inferInsert;
