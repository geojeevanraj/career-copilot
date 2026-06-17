import { pgTable, uuid, integer, jsonb, timestamp } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { users } from './users.js';
import { resumes } from './resumes.js';
import { jobDescriptions } from './job-descriptions.js';
import { learningPlans } from './learning-plans.js';

/**
 * Gap Analyses Table
 * Stores candidate match results comparing a resume against a target job description.
 */
export const gapAnalyses = pgTable('gap_analyses', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  resumeId: uuid('resume_id').references(() => resumes.id, { onDelete: 'cascade' }).notNull(),
  jobDescriptionId: uuid('job_description_id').references(() => jobDescriptions.id, { onDelete: 'cascade' }).notNull(),
  matchScore: integer('match_score').notNull(), // Matching compatibility score (0-100)
  missingSkills: jsonb('missing_skills'), // List of skill names / topics identified as missing gaps
  matchingSkills: jsonb('matching_skills'), // List of skill names / topics matching the resume
  detailedReport: jsonb('detailed_report'), // Comprehensive report detailing SWOT, review, guidance
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
});

/**
 * Gap Analyses Relations
 * Links gap analyses to users, resumes, job descriptions, and downstream learning plans.
 */
export const gapAnalysesRelations = relations(gapAnalyses, ({ one, many }) => ({
  user: one(users, {
    fields: [gapAnalyses.userId],
    references: [users.id],
  }),
  resume: one(resumes, {
    fields: [gapAnalyses.resumeId],
    references: [resumes.id],
  }),
  jobDescription: one(jobDescriptions, {
    fields: [gapAnalyses.jobDescriptionId],
    references: [jobDescriptions.id],
  }),
  learningPlans: many(learningPlans),
}));

export type GapAnalysis = typeof gapAnalyses.$inferSelect;
export type NewGapAnalysis = typeof gapAnalyses.$inferInsert;
