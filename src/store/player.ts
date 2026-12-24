import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { deviceStore } from '../lib/native';

/** seconds to read what comes next and get into position */
export const BREAKS = [10, 15, 20, 30];

interface PlayerSettings {
  breakSecs: number;
  sound: boolean;
  setBreak: (secs: number) => void;
  setSound: (on: boolean) => void;
}

/** how the routine player behaves on this device */
export const usePlayer = create<PlayerSettings>()(
  persist(
    (set) => ({
      breakSecs: 15,
      sound: true,
      setBreak: (breakSecs) => set({ breakSecs }),
      setSound: (sound) => set({ sound }),
    }),
    { name: 'calym:player:v1', version: 1, storage: createJSONStorage(deviceStore) },
  ),
);
