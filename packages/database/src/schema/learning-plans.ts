import { pgTable, uuid, varchar, text, integer, boolean, timestamp } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { users } from './users.js';
import { gapAnalyses } from './gap-analyses.js';

/**
 * Learning Plans Table
 * Stores AI-generated learning paths and roadmaps for candidates.
 */
export const learningPlans = pgTable('learning_plans', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  gapAnalysisId: uuid('gap_analysis_id').references(() => gapAnalyses.id, { onDelete: 'cascade' }),
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description'),
  status: varchar('status', { length: 50 }).notNull().default('not_started'), // e.g., 'not_started', 'in_progress', 'completed'
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
});

/**
 * Learning Plan Milestones Table
 * Relational phases/modules comprising a learning plan.
 */
export const learningPlanMilestones = pgTable('learning_plan_milestones', {
  id: uuid('id').defaultRandom().primaryKey(),
  learningPlanId: uuid('learning_plan_id').references(() => learningPlans.id, { onDelete: 'cascade' }).notNull(),
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description'),
  order: integer('order').notNull(),
  isCompleted: boolean('is_completed').notNull().default(false),
  completedAt: timestamp('completed_at', { withTimezone: true, mode: 'date' }),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
});

/**
 * Learning Plan Tasks Table
 * Individual action items/study modules within a milestone.
 */
export const learningPlanTasks = pgTable('learning_plan_tasks', {
  id: uuid('id').defaultRandom().primaryKey(),
  milestoneId: uuid('milestone_id').references(() => learningPlanMilestones.id, { onDelete: 'cascade' }).notNull(),
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description'),
  url: varchar('url', { length: 512 }), // External link to study reference/docs
  isCompleted: boolean('is_completed').notNull().default(false),
  completedAt: timestamp('completed_at', { withTimezone: true, mode: 'date' }),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
});

/**
 * Learning Plans Relations
 */
export const learningPlansRelations = relations(learningPlans, ({ one, many }) => ({
  user: one(users, {
    fields: [learningPlans.userId],
    references: [users.id],
  }),
  gapAnalysis: one(gapAnalyses, {
    fields: [learningPlans.gapAnalysisId],
    references: [gapAnalyses.id],
  }),
  milestones: many(learningPlanMilestones),
}));

/**
 * Learning Plan Milestones Relations
 */
export const learningPlanMilestonesRelations = relations(learningPlanMilestones, ({ one, many }) => ({
  learningPlan: one(learningPlans, {
    fields: [learningPlanMilestones.learningPlanId],
    references: [learningPlans.id],
  }),
  tasks: many(learningPlanTasks),
}));

/**
 * Learning Plan Tasks Relations
 */
export const learningPlanTasksRelations = relations(learningPlanTasks, ({ one }) => ({
  milestone: one(learningPlanMilestones, {
    fields: [learningPlanTasks.milestoneId],
    references: [learningPlanMilestones.id],
  }),
}));

export type LearningPlan = typeof learningPlans.$inferSelect;
export type NewLearningPlan = typeof learningPlans.$inferInsert;
export type LearningPlanMilestone = typeof learningPlanMilestones.$inferSelect;
export type NewLearningPlanMilestone = typeof learningPlanMilestones.$inferInsert;
export type LearningPlanTask = typeof learningPlanTasks.$inferSelect;
export type NewLearningPlanTask = typeof learningPlanTasks.$inferInsert;
