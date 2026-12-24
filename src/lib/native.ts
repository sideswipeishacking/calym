import { useEffect, useRef } from 'react';
import type { Boot, FromApp, Haptic, ToApp } from './nativeMessages';

/**
 * The phone and tablet app (mobile/) shows these same screens inside its own web view. This file is the
 * only link between the two: small JSON messages both ways. In the website build `isApp` is a constant
 * `false`, so everything that depends on it is left out of the bundle.
 */
export const isApp = import.meta.env.VITE_NATIVE === '1';

/** where progress lives, for sentences like "everything stays …" */
export const HERE = isApp ? 'on this device' : 'in this browser';

declare global {
  interface Window {
    __CALYM__?: Boot;
    ReactNativeWebView?: { postMessage: (s: string) => void };
    calymReceive?: (m: FromApp) => void;
  }
}

export const boot = (): Boot | undefined => window.__CALYM__;

export function toApp(m: ToApp) {
  if (isApp) window.ReactNativeWebView?.postMessage(JSON.stringify(m));
}

/* ---------- storage ---------- */

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** a copy in memory, filled by the app before the page starts; every change is sent back and saved natively */
function appStore(): Store {
  const mem = new Map(Object.entries(boot()?.store ?? {}));
  return {
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, v) => {
      if (mem.get(k) === v) return;
      mem.set(k, v);
      toApp({ type: 'store', key: k, value: v });
    },
    removeItem: (k) => {
      if (mem.delete(k)) toApp({ type: 'store', key: k, value: null });
    },
  };
}
const inApp = isApp ? appStore() : null;

/** the browser's local storage on the website, the app's own storage in the app */
export const deviceStore = (): Store => inApp ?? window.localStorage;

/* ---------- device features ---------- */

export const haptic = (kind: Haptic) => toApp({ type: 'haptic', kind });

/** keep the screen on while `on` is true: the app's own lock, or the browser's where it has one */
export function useKeepAwake(on: boolean) {
  useEffect(() => {
    if (!on) return;
    if (isApp) {
      toApp({ type: 'awake', on: true });
      return () => toApp({ type: 'awake', on: false });
    }
    let lock: { release: () => Promise<void> } | null = null;
    let off = false;
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } };
    nav.wakeLock
      ?.request('screen')
      .then((w) => {
        if (off) void w.release().catch(() => {});
        else lock = w;
      })
      .catch(() => {});
    return () => {
      off = true;
      lock?.release().catch(() => {});
    };
  }, [on]);
}

let waiting: Partial<{ exported: (ok: boolean) => void; imported: (t: string | null) => void }> = {};
/** the app's share sheet; false if the file could not be shared */
export const shareFile = (name: string, text: string) =>
  new Promise<boolean>((done) => {
    waiting.exported = done;
    toApp({ type: 'export', name, text });
  });
/** the app's file picker; null if nothing readable was chosen */
export const pickFile = () =>
  new Promise<string | null>((done) => {
    waiting.imported = done;
    toApp({ type: 'import' });
  });
export function settle(m: Extract<FromApp, { type: 'exported' | 'imported' }>) {
  if (m.type === 'exported') waiting.exported?.(m.ok);
  else waiting.imported?.(m.text);
  waiting = {};
}

/* ---------- the back button ---------- */

const overlays: (() => void)[] = [];
export const topOverlay = () => overlays.at(-1);

/** while `close` is set, the phone's back button (or back swipe) calls it instead of leaving the page */
export function useAppBack(close: (() => void) | null) {
  const fn = useRef(close);
  useEffect(() => {
    fn.current = close;
  });
  const on = isApp && close !== null;
  useEffect(() => {
    if (!on) return;
    const f = () => fn.current?.();
    overlays.push(f);
    return () => {
      overlays.splice(overlays.indexOf(f), 1);
    };
  }, [on]);
}
