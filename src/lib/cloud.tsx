import { useEffect, useRef, type ReactNode } from 'react';
import { create } from 'zustand';
import { ConvexReactClient, useConvexAuth, useConvexConnectionState, useMutation, useQuery } from 'convex/react';
import { ConvexAuthProvider } from '@convex-dev/auth/react';
import { api } from '../../convex/_generated/api';
import { progressData, readProgress, useProgress, type ProgressData } from '../store/progress';
import { useWorkouts, type WorkoutLog } from '../store/workouts';
import { deviceStore, isApp } from './native';
import type { Workout } from './workout';

/**
 * Optional accounts. With VITE_CONVEX_URL set at build time, people can sign in and their progress
 * and workouts follow them between devices. Without it the site works exactly as before, on one device.
 *
 * Sync: the first time an account meets a device, the two are merged so nothing is lost. After that
 * the newest copy wins: a change on this device is pushed a moment later, and a change from another
 * device replaces this one (or is merged, if this device has changes it has not sent yet). A change
 * counts as sent only when the server says so: made offline, it waits here, even if the app is closed.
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
      // in the app the sign-in is kept in the phone's keychain instead of the web view
      storage={isApp ? deviceStore() : undefined}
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
  /** changed here and not yet confirmed by the server */
  dirtyP: boolean;
  dirtyW: boolean;
}
const SYNC_KEY = 'calym:sync:v1';

function loadSync(): SyncState {
  try {
    const d = JSON.parse(deviceStore().getItem(SYNC_KEY) ?? 'null');
    if (d && typeof d.user === 'string') return d as SyncState;
  } catch {
    /* fall through */
  }
  return { user: '', progressAt: 0, workoutsAt: 0, dirtyP: true, dirtyW: true };
}
function saveSync(s: SyncState) {
  deviceStore().setItem(SYNC_KEY, JSON.stringify(s));
}
/** forget the account on this device (after sign-out with clearing, or deletion) */
export function forgetSync() {
  deviceStore().removeItem(SYNC_KEY);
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

function readWorkouts(json: string): WorkoutsData | null {
  try {
    const d = JSON.parse(json) as WorkoutsData | null;
    return Array.isArray(d?.saved) && Array.isArray(d.log) ? { saved: d.saved, log: d.log } : null;
  } catch {
    return null;
  }
}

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

/** the account holds two separate copies, progress and workouts; this is how each is read, merged and written */
interface Part<T> {
  copy: 'progress' | 'workouts';
  at: 'progressAt' | 'workoutsAt';
  dirty: 'dirtyP' | 'dirtyW';
  read: (json: string) => T | null;
  here: () => T;
  merge: (here: T, cloud: T) => T;
  apply: (d: T) => void;
}
const PROGRESS: Part<ProgressData> = {
  copy: 'progress',
  at: 'progressAt',
  dirty: 'dirtyP',
  read: readProgress,
  here: progressData,
  merge: mergeProgress,
  apply: applyProgress,
};
const WORKOUTS: Part<WorkoutsData> = {
  copy: 'workouts',
  at: 'workoutsAt',
  dirty: 'dirtyW',
  read: readWorkouts,
  here: workoutsData,
  merge: mergeWorkouts,
  apply: applyWorkouts,
};
type AccountCopy = Record<Part<unknown>['copy'], string> & Record<Part<unknown>['at'], number>;

/** take over a newer account copy */
function pull<T>(p: Part<T>, m: AccountCopy, st: SyncState) {
  if (m[p.at] <= st[p.at]) return;
  const cloud = p.read(m[p.copy]);
  if (cloud) {
    const next = st[p.dirty] ? p.merge(p.here(), cloud) : cloud;
    p.apply(next);
    st[p.dirty] = st[p.dirty] && JSON.stringify(next) !== JSON.stringify(cloud);
  }
  st[p.at] = m[p.at];
}

function CloudSync() {
  const { isAuthenticated } = useConvexAuth();
  const { isWebSocketConnected: connected } = useConvexConnectionState();
  const me = useQuery(api.profile.me, isAuthenticated ? {} : 'skip');
  const saveProgress = useMutation(api.profile.saveProgress);
  const saveWorkouts = useMutation(api.profile.saveWorkouts);
  const setStatus = useCloudStatus((s) => s.set);
  const timer = useRef<number | undefined>(undefined);
  const sending = useRef(new Set<string>());
  const now = useRef({ me, connected });
  now.current = { me, connected };

  // reconcile this device with the account copy; called when either side changes
  const reconcile = useRef(() => {});
  const later = useRef(() => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => reconcile.current(), 1200);
  }).current;

  const push = <T,>(p: Part<T>, st: SyncState, send: (json: string, at: number) => Promise<boolean>) => {
    const json = JSON.stringify(p.here());
    const at = Math.max(Date.now(), st[p.at] + 1);
    sending.current.add(p.copy);
    setStatus('saving');
    send(json, at).then(
      (saved) => {
        sending.current.delete(p.copy);
        const s = loadSync();
        if (s.user !== st.user) return;
        // not saved: another device was faster, and its copy is merged in on the next round
        if (saved) {
          s[p.at] = Math.max(s[p.at], at);
          if (JSON.stringify(p.here()) === json) s[p.dirty] = false;
          saveSync(s);
        }
        if (!s.dirtyP && !s.dirtyW) setStatus('saved');
        later();
      },
      () => {
        sending.current.delete(p.copy);
        setStatus('error');
      },
    );
  };

  reconcile.current = () => {
    const m = now.current.me;
    if (!m) return;
    let st = loadSync();
    // first meeting of this account and this device: merge whatever is here into it
    if (st.user !== m.id) st = { user: m.id, progressAt: 0, workoutsAt: 0, dirtyP: true, dirtyW: true };

    // a copy on its way to the server is settled first
    const free = (p: { copy: string }) => !sending.current.has(p.copy);
    if (free(PROGRESS)) pull(PROGRESS, m, st);
    if (free(WORKOUTS)) pull(WORKOUTS, m, st);
    saveSync(st);

    // offline, changes wait: sent blindly later, they could replace what another device saved meanwhile
    if (!now.current.connected) return;
    if (st.dirtyP && free(PROGRESS)) push(PROGRESS, st, (progress, at) => saveProgress({ progress, at }));
    if (st.dirtyW && free(WORKOUTS)) push(WORKOUTS, st, (workouts, at) => saveWorkouts({ workouts, at }));
  };

  // local changes: mark dirty, push shortly after the last one
  useEffect(() => {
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
  }, [later]);

  // back online: the account copy arrives first, then the changes that waited here are sent
  useEffect(() => {
    if (connected) later();
  }, [connected, later]);

  // the account copy changed (sign-in, or another device saved)
  useEffect(() => {
    useCloudStatus.setState({ user: me ? (me.username ?? 'you') : null });
    if (me) reconcile.current();
  }, [me]);

  return null;
}
