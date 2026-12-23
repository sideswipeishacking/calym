import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Benchmark } from '../data/types';

export interface Attempt {
  skillId: string;
  stepId: string;
  /** best set: seconds for holds, reps or clean landings otherwise */
  value: number;
  /** number of sets that reached `value` */
  sets: number;
  passed: boolean;
  at: string;
}

export interface TestResult {
  takenAt: string;
  answers: Record<string, number | string | boolean | string[]>;
  scores: Record<string, number>;
  levels: { cali: number; gym: number };
  credited: string[];
}

interface ProgressState {
  version: 1;
  attempts: Attempt[];
  /** stepId → ISO date it was passed */
  passed: Record<string, string>;
  /** skills marked done from the level test or by hand ("I already have this") */
  credited: string[];
  test: TestResult | null;
  warmups: string[];
  /** finished stretching routines (ISO dates) */
  stretches: string[];
  /** last skill unlocked — drives the unlock celebration once */
  lastUnlock: string | null;

  logAttempt: (a: Omit<Attempt, 'passed' | 'at'>, benchmark: Benchmark) => boolean;
  credit: (skillIds: string[]) => void;
  uncredit: (skillId: string) => void;
  setTest: (t: TestResult) => void;
  logWarmup: () => void;
  logStretch: () => void;
  setLastUnlock: (id: string | null) => void;
  importData: (json: string) => boolean;
  reset: () => void;
}

export const meets = (b: Benchmark, value: number, sets: number) => value >= b.target && sets >= b.sets;

const empty = {
  version: 1 as const,
  attempts: [],
  passed: {},
  credited: [],
  test: null,
  warmups: [],
  stretches: [],
  lastUnlock: null,
};

export const useProgress = create<ProgressState>()(
  persist(
    (set) => ({
      ...empty,
      logAttempt: (a, benchmark) => {
        const ok = meets(benchmark, a.value, a.sets);
        const at = new Date().toISOString();
        set((s) => ({
          attempts: [...s.attempts, { ...a, passed: ok, at }].slice(-2000),
          passed: ok && !s.passed[a.stepId] ? { ...s.passed, [a.stepId]: at } : s.passed,
        }));
        return ok;
      },
      credit: (ids) => set((s) => ({ credited: [...new Set([...s.credited, ...ids])] })),
      uncredit: (id) => set((s) => ({ credited: s.credited.filter((c) => c !== id) })),
      setTest: (t) => set((s) => ({ test: t, credited: [...new Set([...s.credited, ...t.credited])] })),
      logWarmup: () => set((s) => ({ warmups: [...s.warmups, new Date().toISOString()].slice(-500) })),
      logStretch: () => set((s) => ({ stretches: [...(s.stretches ?? []), new Date().toISOString()].slice(-500) })),
      setLastUnlock: (id) => set({ lastUnlock: id }),
      importData: (json) => {
        try {
          const d = JSON.parse(json);
          if (d?.version !== 1 || typeof d.passed !== 'object') return false;
          set({
            attempts: Array.isArray(d.attempts) ? d.attempts : [],
            passed: d.passed ?? {},
            credited: Array.isArray(d.credited) ? d.credited : [],
            test: d.test ?? null,
            warmups: Array.isArray(d.warmups) ? d.warmups : [],
            stretches: Array.isArray(d.stretches) ? d.stretches : [],
          });
          return true;
        } catch {
          return false;
        }
      },
      reset: () => set({ ...empty }),
    }),
    { name: 'calym:v1', version: 1 },
  ),
);

/** the saved part of the store: what a progress file and the account copy hold */
export interface ProgressData {
  version: 1;
  attempts: Attempt[];
  passed: Record<string, string>;
  credited: string[];
  test: TestResult | null;
  warmups: string[];
  stretches: string[];
}

export function progressData(): ProgressData {
  const s = useProgress.getState();
  return { version: 1, attempts: s.attempts, passed: s.passed, credited: s.credited, test: s.test, warmups: s.warmups, stretches: s.stretches ?? [] };
}

export function exportProgress(): string {
  return JSON.stringify({ ...progressData(), exportedAt: new Date().toISOString() }, null, 1);
}
