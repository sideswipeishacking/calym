import { v } from 'convex/values';
import { internalMutation } from './_generated/server';

/** called by Convex Auth when a new account signs up: make the user row and an empty profile */
export const createUser = internalMutation({
  args: { method: v.object({ name: v.literal('usernamePassword'), profile: v.object({}) }) },
  returns: v.id('users'),
  handler: async (ctx) => {
    const now = Date.now();
    const userId = await ctx.db.insert('users', { createdAt: now });
    await ctx.db.insert('profiles', { userId, progress: '', progressAt: 0, workouts: '', workoutsAt: 0 });
    return userId;
  },
});
