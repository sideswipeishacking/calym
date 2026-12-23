import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

/**
 * Calym's own data. Accounts are a username and a password, which live in the Convex Auth
 * components (the password only as a hash). Nothing here identifies a person: a user row is an
 * id and a date, and a profile is that user's training progress and saved workouts.
 */
export default defineSchema({
  users: defineTable({
    createdAt: v.number(),
  }),
  profiles: defineTable({
    userId: v.id('users'),
    /** the progress store (passed steps, attempts, level test, warm-ups) as JSON */
    progress: v.string(),
    /** client time of the last progress change that was saved, ms */
    progressAt: v.number(),
    /** saved workouts and the workout log as JSON */
    workouts: v.string(),
    workoutsAt: v.number(),
  }).index('by_user', ['userId']),
});
