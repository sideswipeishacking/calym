import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { deviceStore } from '../lib/native';
import type { Workout } from '../lib/workout';

export interface WorkoutLog {
  workoutId: string;
  name: string;
  minutes: number;
  at: string;
}

interface WorkoutState {
  /** saved workouts, newest first */
  saved: Workout[];
  /** finished workouts */
  log: WorkoutLog[];
  /** when the saved list last changed (ISO), for syncing */
  changedAt: string;
  save: (w: Workout) => void;
  remove: (id: string) => void;
  logDone: (w: Workout) => void;
  /** replace everything (cloud sync, import) */
  replace: (d: { saved: Workout[]; log: WorkoutLog[]; changedAt?: string }) => void;
}

const now = () => new Date().toISOString();

export const useWorkouts = create<WorkoutState>()(
  persist(
    (set) => ({
      saved: [],
      log: [],
      changedAt: '',
      save: (w) => set((s) => ({ saved: [w, ...s.saved.filter((x) => x.id !== w.id)].slice(0, 50), changedAt: now() })),
      remove: (id) => set((s) => ({ saved: s.saved.filter((x) => x.id !== id), changedAt: now() })),
      logDone: (w) =>
        set((s) => ({ log: [...s.log, { workoutId: w.id, name: w.name, minutes: w.minutes, at: now() }].slice(-500), changedAt: now() })),
      replace: (d) => set({ saved: d.saved.slice(0, 50), log: d.log.slice(-500), changedAt: d.changedAt ?? now() }),
    }),
    { name: 'calym:workouts:v1', version: 1, storage: createJSONStorage(deviceStore) },
  ),
);
