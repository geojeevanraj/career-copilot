import { pgTable, uuid, varchar, timestamp, integer } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { resumes } from './resumes.js';
import { jobDescriptions } from './job-descriptions.js';
import { gapAnalyses } from './gap-analyses.js';
import { learningPlans } from './learning-plans.js';
import { mockInterviews } from './mock-interviews.js';
import { userSkills } from './skills.js';

/**
 * Users Table
 * Stores candidate accounts and baseline credentials.
 */
export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 255 }).notNull(),
  name: varchar('name', { length: 255 }),
  loginAttempts: integer('login_attempts').default(0).notNull(),
  lockoutUntil: timestamp('lockout_until', { withTimezone: true, mode: 'date' }),
  tokenVersion: integer('token_version').default(1).notNull(),
  verificationTokenHash: varchar('verification_token_hash', { length: 64 }),
  verificationExpiresAt: timestamp('verification_expires_at', { withTimezone: true, mode: 'date' }),
  passwordResetTokenHash: varchar('password_reset_token_hash', { length: 64 }),
  passwordResetExpiresAt: timestamp('password_reset_expires_at', { withTimezone: true, mode: 'date' }),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
});

/**
 * Users Relations
 * One-to-many associations mapping to documents and activities.
 */
export const usersRelations = relations(users, ({ many }) => ({
  resumes: many(resumes),
  jobDescriptions: many(jobDescriptions),
  gapAnalyses: many(gapAnalyses),
  learningPlans: many(learningPlans),
  mockInterviews: many(mockInterviews),
  userSkills: many(userSkills),
}));

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
