import { ConvexError, v } from 'convex/values';
import { getAuthUserId } from '@convex-dev/auth/server';
import { mutation, query, type MutationCtx } from './_generated/server';
import { components } from './_generated/api';

// documents are capped at 1 MiB; progress keeps at most 2000 attempts, workouts 50 plans and 500 log rows
const MAX_JSON = 700_000;

function checkJson(s: string, what: string) {
  if (s.length > MAX_JSON) throw new ConvexError(`${what} is too large to save.`);
  try {
    const d = JSON.parse(s);
    if (typeof d !== 'object' || d === null || Array.isArray(d)) throw new Error('not an object');
  } catch {
    throw new ConvexError(`${what} is not valid.`);
  }
}

async function requireUser(ctx: MutationCtx) {
  const userId = await getAuthUserId(ctx);
  if (userId === null) throw new ConvexError('Sign in first.');
  const profile = await ctx.db
    .query('profiles')
    .withIndex('by_user', (q) => q.eq('userId', userId))
    .unique();
  return { userId, profile };
}

/** the signed-in user's profile, or null when signed out */
export const me = query({
  args: {},
  returns: v.union(
    v.null(),
    v.object({
      id: v.id('users'),
      username: v.union(v.string(), v.null()),
      createdAt: v.number(),
      progress: v.string(),
      progressAt: v.number(),
      workouts: v.string(),
      workoutsAt: v.number(),
    }),
  ),
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return null;
    const user = await ctx.db.get('users', userId);
    if (user === null) return null;
    const profile = await ctx.db
      .query('profiles')
      .withIndex('by_user', (q) => q.eq('userId', userId))
      .unique();
    const username = await ctx.runQuery(components.authUsername.public.getUsername, { userId });
    return {
      id: userId,
      username,
      createdAt: user.createdAt,
      progress: profile?.progress ?? '',
      progressAt: profile?.progressAt ?? 0,
      workouts: profile?.workouts ?? '',
      workoutsAt: profile?.workoutsAt ?? 0,
    };
  },
});

/** save the progress store; an older copy than the saved one is ignored */
export const saveProgress = mutation({
  args: { progress: v.string(), at: v.number() },
  returns: v.boolean(),
  handler: async (ctx, { progress, at }) => {
    checkJson(progress, 'Progress');
    const { userId, profile } = await requireUser(ctx);
    if (profile === null) {
      await ctx.db.insert('profiles', { userId, progress, progressAt: at, workouts: '', workoutsAt: 0 });
      return true;
    }
    if (at < profile.progressAt) return false;
    await ctx.db.patch('profiles', profile._id, { progress, progressAt: at });
    return true;
  },
});

/** save the saved workouts and the workout log; an older copy than the saved one is ignored */
export const saveWorkouts = mutation({
  args: { workouts: v.string(), at: v.number() },
  returns: v.boolean(),
  handler: async (ctx, { workouts, at }) => {
    checkJson(workouts, 'Workouts');
    const { userId, profile } = await requireUser(ctx);
    if (profile === null) {
      await ctx.db.insert('profiles', { userId, progress: '', progressAt: 0, workouts, workoutsAt: at });
      return true;
    }
    if (at < profile.workoutsAt) return false;
    await ctx.db.patch('profiles', profile._id, { workouts, workoutsAt: at });
    return true;
  },
});

/**
 * Delete the account and everything stored for it: profile, user row, username, password hash
 * (overwritten, since the password component has no delete) and every session. The current
 * password is asked again, so a stolen session alone cannot delete an account.
 */
export const deleteAccount = mutation({
  args: { password: v.string() },
  returns: v.union(
    v.object({ ok: v.literal(true) }),
    v.object({ ok: v.literal(false), error: v.union(v.literal('WRONG_PASSWORD'), v.literal('RATE_LIMITED')), retryAfterMs: v.optional(v.number()) }),
  ),
  handler: async (ctx, { password }) => {
    const { userId, profile } = await requireUser(ctx);
    const check = await ctx.runMutation(components.authPassword.public.verifyPassword, { userId, password });
    if (!check.success) {
      if (check.userError.error === 'RATE_LIMITED') return { ok: false as const, error: 'RATE_LIMITED' as const, retryAfterMs: check.userError.retryAfterMs };
      return { ok: false as const, error: 'WRONG_PASSWORD' as const };
    }
    if (profile !== null) await ctx.db.delete('profiles', profile._id);
    await ctx.runMutation(components.authUsername.public.deleteUsername, { userId });
    // replace the stored hash with one of a random secret nobody knows
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    const random = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    await ctx.runMutation(components.authPassword.public._internal_dangerous_setPassword, { userId, password: random, minimumLength: 10 });
    const sessions = await ctx.runQuery(components.auth.public.listSessions, { userId });
    await ctx.runMutation(components.auth.public.revokeSessions, { sessionIds: sessions.map((s) => s.sessionId) });
    await ctx.db.delete('users', userId);
    return { ok: true as const };
  },
});
