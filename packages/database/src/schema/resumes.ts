import { pgTable, uuid, varchar, integer, jsonb, timestamp } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { users } from './users.js';
import { gapAnalyses } from './gap-analyses.js';

/**
 * Resumes Table
 * Stores candidate uploaded files and their extracted parser JSON metadata.
 */
export const resumes = pgTable('resumes', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  fileName: varchar('file_name', { length: 255 }).notNull(),
  fileKey: varchar('file_key', { length: 512 }).notNull(), // S3/MinIO file reference key
  fileSize: integer('file_size'),
  parsedData: jsonb('parsed_data'), // Extracted resume profile: experience, education, skills, structure
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
});

/**
 * Resumes Relations
 * Links resumes back to candidate owners and forward to gap analyses.
 */
export const resumesRelations = relations(resumes, ({ one, many }) => ({
  user: one(users, {
    fields: [resumes.userId],
    references: [users.id],
  }),
  gapAnalyses: many(gapAnalyses),
}));

export type Resume = typeof resumes.$inferSelect;
export type NewResume = typeof resumes.$inferInsert;
