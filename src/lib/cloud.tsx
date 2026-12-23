import { useEffect, useRef, type ReactNode } from 'react';
import { create } from 'zustand';
import { ConvexReactClient, useConvexAuth, useMutation, useQuery } from 'convex/react';
import { ConvexAuthProvider } from '@convex-dev/auth/react';
import { api } from '../../convex/_generated/api';
import { progressData, useProgress, type ProgressData } from '../store/progress';
import { useWorkouts, type WorkoutLog } from '../store/workouts';
import type { Workout } from './workout';

/**
 * Optional accounts. With VITE_CONVEX_URL set at build time, people can sign in and their progress
 * and workouts follow them between devices. Without it the site works exactly as before, on one device.
 *
 * Sync: the first time an account meets a device, the two are merged so nothing is lost. After that
 * the newest copy wins: a change on this device is pushed a moment later, and a change from another
 * device replaces this one (or is merged, if this device has changes it has not sent yet).
 */
const URL_ = import.meta.env.VITE_CONVEX_URL as string | undefined;
export const cloudEnabled = Boolean(URL_);
const client = URL_ ? new ConvexReactClient(URL_) : null;

export const authApi = api.auth;
export const profileApi = api.profile;

export function CloudProvider({ children }: { children: ReactNode }) {
  if (!client) return <>{children}</>;
  return (
    <ConvexAuthProvider
      client={client}
      api={{ refreshSession: api.auth.refreshSession, signOut: api.auth.signOut, isAuthenticated: api.auth.isAuthenticated }}
      ambientSignIns={[]}
    >
      <CloudSync />
      {children}
    </ConvexAuthProvider>
  );
}

/* ---------- sync status, for the profile page ---------- */

type Status = 'idle' | 'saving' | 'saved' | 'error';
export const useCloudStatus = create<{
  status: Status;
  at: number;
  /** username of the signed-in account, null when signed out */
  user: string | null;
  set: (s: Status) => void;
}>()((set) => ({
  status: 'idle',
  at: 0,
  user: null,
  set: (status) => set({ status, at: Date.now() }),
}));

/* ---------- what this device last agreed with the account ---------- */

interface SyncState {
  /** account the device last synced with */
  user: string;
  /** account copy this device is level with (server stamps, ms) */
  progressAt: number;
  workoutsAt: number;
  /** changed here since the last successful push */
  dirtyP: boolean;
  dirtyW: boolean;
}
const SYNC_KEY = 'calym:sync:v1';

function loadSync(): SyncState {
  try {
    const d = JSON.parse(localStorage.getItem(SYNC_KEY) ?? 'null');
    if (d && typeof d.user === 'string') return d as SyncState;
  } catch {
    /* fall through */
  }
  return { user: '', progressAt: 0, workoutsAt: 0, dirtyP: true, dirtyW: true };
}
function saveSync(s: SyncState) {
  localStorage.setItem(SYNC_KEY, JSON.stringify(s));
}
/** forget the account on this device (after sign-out with clearing, or deletion) */
export function forgetSync() {
  localStorage.removeItem(SYNC_KEY);
}

/* ---------- merging ---------- */

interface WorkoutsData {
  saved: Workout[];
  log: WorkoutLog[];
}

const uniqSorted = (xs: string[], keep: number) => [...new Set(xs)].sort().slice(-keep);

export function mergeProgress(a: ProgressData, b: ProgressData): ProgressData {
  const key = (x: ProgressData['attempts'][number]) => `${x.at}|${x.stepId}|${x.value}|${x.sets}`;
  const attempts = [...new Map([...a.attempts, ...b.attempts].map((x) => [key(x), x])).values()]
    .sort((x, y) => x.at.localeCompare(y.at))
    .slice(-2000);
  const passed: Record<string, string> = { ...a.passed };
  for (const [k, at] of Object.entries(b.passed)) if (!passed[k] || at < passed[k]) passed[k] = at;
  const test = !a.test ? b.test : !b.test ? a.test : a.test.takenAt >= b.test.takenAt ? a.test : b.test;
  return {
    version: 1,
    attempts,
    passed,
    credited: [...new Set([...a.credited, ...b.credited])],
    test,
    warmups: uniqSorted([...a.warmups, ...b.warmups], 500),
    stretches: uniqSorted([...a.stretches, ...b.stretches], 500),
  };
}

export function mergeWorkouts(a: WorkoutsData, b: WorkoutsData): WorkoutsData {
  const saved = [...new Map([...b.saved, ...a.saved].map((w) => [w.id, w])).values()]
    .sort((x, y) => y.createdAt.localeCompare(x.createdAt))
    .slice(0, 50);
  const log = [...new Map([...a.log, ...b.log].map((l) => [`${l.workoutId}|${l.at}`, l])).values()]
    .sort((x, y) => x.at.localeCompare(y.at))
    .slice(-500);
  return { saved, log };
}

function parse<T>(json: string, ok: (d: unknown) => boolean): T | null {
  if (!json) return null;
  try {
    const d = JSON.parse(json);
    return ok(d) ? (d as T) : null;
  } catch {
    return null;
  }
}
const isProgress = (d: unknown) => {
  const p = d as ProgressData;
  return p?.version === 1 && typeof p.passed === 'object' && Array.isArray(p.attempts);
};
const isWorkouts = (d: unknown) => Array.isArray((d as WorkoutsData)?.saved) && Array.isArray((d as WorkoutsData)?.log);

const workoutsData = (): WorkoutsData => {
  const s = useWorkouts.getState();
  return { saved: s.saved, log: s.log };
};

/** set while remote data is written into the stores, so it is not mistaken for a local change */
let applying = false;
function applyProgress(d: ProgressData) {
  applying = true;
  try {
    useProgress.getState().importData(JSON.stringify(d));
  } finally {
    applying = false;
  }
}
function applyWorkouts(d: WorkoutsData) {
  applying = true;
  try {
    useWorkouts.getState().replace({ saved: d.saved, log: d.log });
  } finally {
    applying = false;
  }
}

/* ---------- the sync loop ---------- */

function CloudSync() {
  const { isAuthenticated } = useConvexAuth();
  const me = useQuery(api.profile.me, isAuthenticated ? {} : 'skip');
  const saveProgress = useMutation(api.profile.saveProgress);
  const saveWorkouts = useMutation(api.profile.saveWorkouts);
  const setStatus = useCloudStatus((s) => s.set);
  const timer = useRef<number | undefined>(undefined);
  const meRef = useRef(me);
  meRef.current = me;

  // reconcile this device with the account copy; called when either side changes
  const reconcile = useRef(() => {});
  reconcile.current = () => {
    const m = meRef.current;
    if (!m) return;
    let st = loadSync();
    // first meeting of this account and this device: merge whatever is here into it
    if (st.user !== m.id) st = { user: m.id, progressAt: 0, workoutsAt: 0, dirtyP: true, dirtyW: true };

    const pushes: Promise<unknown>[] = [];

    if (m.progressAt > st.progressAt) {
      const cloud = parse<ProgressData>(m.progress, isProgress);
      if (cloud) {
        const next = st.dirtyP ? mergeProgress(progressData(), cloud) : cloud;
        applyProgress(next);
        st.dirtyP = st.dirtyP && JSON.stringify(next) !== JSON.stringify(cloud);
      }
      st.progressAt = m.progressAt;
    }
    if (st.dirtyP) {
      const at = Math.max(Date.now(), st.progressAt + 1);
      st.progressAt = at;
      st.dirtyP = false;
      pushes.push(
        saveProgress({ progress: JSON.stringify(progressData()), at }).catch((e) => {
          saveSync({ ...loadSync(), dirtyP: true });
          throw e;
        }),
      );
    }

    if (m.workoutsAt > st.workoutsAt) {
      const cloud = parse<WorkoutsData>(m.workouts, isWorkouts);
      if (cloud) {
        const next = st.dirtyW ? mergeWorkouts(workoutsData(), cloud) : cloud;
        applyWorkouts(next);
        st.dirtyW = st.dirtyW && JSON.stringify(next) !== JSON.stringify({ saved: cloud.saved, log: cloud.log });
      }
      st.workoutsAt = m.workoutsAt;
    }
    if (st.dirtyW) {
      const at = Math.max(Date.now(), st.workoutsAt + 1);
      st.workoutsAt = at;
      st.dirtyW = false;
      pushes.push(
        saveWorkouts({ workouts: JSON.stringify(workoutsData()), at }).catch((e) => {
          saveSync({ ...loadSync(), dirtyW: true });
          throw e;
        }),
      );
    }

    saveSync(st);
    if (pushes.length) {
      setStatus('saving');
      Promise.all(pushes).then(
        () => setStatus('saved'),
        () => setStatus('error'),
      );
    }
  };

  // local changes: mark dirty, push shortly after the last one
  useEffect(() => {
    const later = () => {
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => reconcile.current(), 1200);
    };
    const unP = useProgress.subscribe((s, p) => {
      if (applying) return;
      if (s.attempts === p.attempts && s.passed === p.passed && s.credited === p.credited && s.test === p.test && s.warmups === p.warmups && s.stretches === p.stretches) return;
      saveSync({ ...loadSync(), dirtyP: true });
      later();
    });
    const unW = useWorkouts.subscribe((s, p) => {
      if (applying) return;
      if (s.saved === p.saved && s.log === p.log) return;
      saveSync({ ...loadSync(), dirtyW: true });
      later();
    });
    return () => {
      unP();
      unW();
      window.clearTimeout(timer.current);
    };
  }, []);

  // the account copy changed (sign-in, or another device saved)
  useEffect(() => {
    useCloudStatus.setState({ user: me ? (me.username ?? 'you') : null });
    if (me) reconcile.current();
  }, [me]);

  return null;
}
