import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Benchmark } from '../data/types';
import { deviceStore } from '../lib/native';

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
        const d = readProgress(json);
        if (d) set(d);
        return d !== null;
      },
      reset: () => set({ ...empty }),
    }),
    { name: 'calym:v1', version: 1, storage: createJSONStorage(deviceStore) },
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

const isObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const isText = (x: unknown): x is string => typeof x === 'string';
const isDate = (x: unknown): x is string => isText(x) && !Number.isNaN(Date.parse(x));
const isAnswer = (x: unknown) => isText(x) || typeof x === 'boolean' || Number.isFinite(x) || (Array.isArray(x) && x.every(isText));
const list = <T>(x: unknown, ok: (e: unknown) => e is T): T[] => (Array.isArray(x) ? x.filter(ok) : []);
const record = <T>(x: unknown, ok: (e: unknown) => boolean) =>
  Object.fromEntries(Object.entries(isObject(x) ? x : {}).filter(([, v]) => ok(v))) as Record<string, T>;

const isAttempt = (x: unknown): x is Attempt =>
  isObject(x) && isText(x.skillId) && isText(x.stepId) && Number.isFinite(x.value) && Number.isFinite(x.sets) && typeof x.passed === 'boolean' && isDate(x.at);

function readTest(x: unknown): TestResult | null {
  if (!isObject(x) || !isDate(x.takenAt) || !isObject(x.levels)) return null;
  const { cali, gym } = x.levels;
  if (!Number.isFinite(cali) || !Number.isFinite(gym)) return null;
  return {
    takenAt: x.takenAt,
    answers: record(x.answers, isAnswer),
    scores: record(x.scores, Number.isFinite),
    levels: { cali: cali as number, gym: gym as number },
    credited: list(x.credited, isText),
  };
}

/** saved progress from a file or the account, without entries the screens could not show; null if it is something else */
export function readProgress(json: string): ProgressData | null {
  let d: unknown;
  try {
    d = JSON.parse(json);
  } catch {
    return null;
  }
  if (!isObject(d) || d.version !== 1 || !isObject(d.passed)) return null;
  return {
    version: 1,
    attempts: list(d.attempts, isAttempt).slice(-2000),
    passed: record(d.passed, isDate),
    credited: list(d.credited, isText),
    test: readTest(d.test),
    warmups: list(d.warmups, isDate).slice(-500),
    stretches: list(d.stretches, isDate).slice(-500),
  };
}

export function progressData(): ProgressData {
  const s = useProgress.getState();
  return { version: 1, attempts: s.attempts, passed: s.passed, credited: s.credited, test: s.test, warmups: s.warmups, stretches: s.stretches ?? [] };
}

export function exportProgress(): string {
  return JSON.stringify({ ...progressData(), exportedAt: new Date().toISOString() }, null, 1);
}
