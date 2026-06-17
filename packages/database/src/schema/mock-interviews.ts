import { pgTable, uuid, varchar, text, integer, jsonb, timestamp } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { users } from './users.js';
import { jobDescriptions } from './job-descriptions.js';

/**
 * Mock Interviews Table
 * Sessions created for simulated candidate interview runs.
 */
export const mockInterviews = pgTable('mock_interviews', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  jobDescriptionId: uuid('job_description_id').references(() => jobDescriptions.id, { onDelete: 'set null' }), // Nullable if general interview
  title: varchar('title', { length: 255 }).notNull(),
  status: varchar('status', { length: 50 }).notNull().default('scheduled'), // e.g. 'scheduled', 'in_progress', 'completed'
  feedback: jsonb('feedback'), // Overall feedback metadata (strengths, weaknesses, overall score)
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
});

/**
 * Mock Interview Dialogues Table
 * Transcript chat/Q&A log records matching a mock interview.
 */
export const mockInterviewDialogues = pgTable('mock_interview_dialogues', {
  id: uuid('id').defaultRandom().primaryKey(),
  mockInterviewId: uuid('mock_interview_id').references(() => mockInterviews.id, { onDelete: 'cascade' }).notNull(),
  questionText: text('question_text').notNull(),
  answerText: text('answer_text'), // Candidate's actual verbal/written response (nullable until answered)
  feedback: jsonb('feedback'), // Feedback on this specific turn (score, model answers, explanation)
  order: integer('order').notNull(), // Turn indexing order in transcript
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
});

/**
 * Mock Interviews Relations
 */
export const mockInterviewsRelations = relations(mockInterviews, ({ one, many }) => ({
  user: one(users, {
    fields: [mockInterviews.userId],
    references: [users.id],
  }),
  jobDescription: one(jobDescriptions, {
    fields: [mockInterviews.jobDescriptionId],
    references: [jobDescriptions.id],
  }),
  dialogues: many(mockInterviewDialogues),
}));

/**
 * Mock Interview Dialogues Relations
 */
export const mockInterviewDialoguesRelations = relations(mockInterviewDialogues, ({ one }) => ({
  mockInterview: one(mockInterviews, {
    fields: [mockInterviewDialogues.mockInterviewId],
    references: [mockInterviews.id],
  }),
}));

export type MockInterview = typeof mockInterviews.$inferSelect;
export type NewMockInterview = typeof mockInterviews.$inferInsert;
export type MockInterviewDialogue = typeof mockInterviewDialogues.$inferSelect;
export type NewMockInterviewDialogue = typeof mockInterviewDialogues.$inferInsert;
