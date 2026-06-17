import { pgTable, uuid, varchar, text, timestamp, primaryKey } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { users } from './users.js';

/**
 * Skills Table
 * Master taxonomy of technology and professional skills.
 */
export const skills = pgTable('skills', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: varchar('name', { length: 255 }).notNull().unique(),
  category: varchar('category', { length: 100 }), // e.g., 'Frontend', 'Backend', 'DevOps', 'Soft Skills'
  description: text('description'),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
});

/**
 * User Skills Junction Table
 * Associates users with their skills and proficiency levels.
 */
export const userSkills = pgTable('user_skills', {
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  skillId: uuid('skill_id').references(() => skills.id, { onDelete: 'cascade' }).notNull(),
  proficiency: varchar('proficiency', { length: 50 }), // e.g., 'beginner', 'intermediate', 'advanced', 'expert'
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
}, (table) => ({
  pk: primaryKey({ columns: [table.userId, table.skillId] }),
}));

/**
 * Skills Relations
 * Links skills back to users.
 */
export const skillsRelations = relations(skills, ({ many }) => ({
  userSkills: many(userSkills),
}));

/**
 * User Skills Relations
 * Connects the junction records to the User and Skill entities.
 */
export const userSkillsRelations = relations(userSkills, ({ one }) => ({
  user: one(users, {
    fields: [userSkills.userId],
    references: [users.id],
  }),
  skill: one(skills, {
    fields: [userSkills.skillId],
    references: [skills.id],
  }),
}));

export type Skill = typeof skills.$inferSelect;
export type NewSkill = typeof skills.$inferInsert;
export type UserSkill = typeof userSkills.$inferSelect;
export type NewUserSkill = typeof userSkills.$inferInsert;
