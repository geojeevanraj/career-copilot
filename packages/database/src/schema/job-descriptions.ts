import { pgTable, uuid, varchar, text, jsonb, timestamp } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { users } from './users.js';
import { gapAnalyses } from './gap-analyses.js';
import { mockInterviews } from './mock-interviews.js';

/**
 * Job Descriptions Table
 * Stores candidate target job description postings and their parsed requirements.
 */
export const jobDescriptions = pgTable('job_descriptions', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  title: varchar('title', { length: 255 }).notNull(),
  company: varchar('company', { length: 255 }),
  rawText: text('raw_text').notNull(),
  parsedRequirements: jsonb('parsed_requirements'), // Extracted skills list, role level, years of experience
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
});

/**
 * Job Descriptions Relations
 * Links descriptions to users, matching gap analyses, and mock interview sessions.
 */
export const jobDescriptionsRelations = relations(jobDescriptions, ({ one, many }) => ({
  user: one(users, {
    fields: [jobDescriptions.userId],
    references: [users.id],
  }),
  gapAnalyses: many(gapAnalyses),
  mockInterviews: many(mockInterviews),
}));

export type JobDescription = typeof jobDescriptions.$inferSelect;
export type NewJobDescription = typeof jobDescriptions.$inferInsert;
