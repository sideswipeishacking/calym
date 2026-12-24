import * as SecureStore from 'expo-secure-store';
import Storage from 'expo-sqlite/kv-store';

/**
 * Everything the course saves, kept in the app's own database instead of the web view, which the system may
 * clear. The sign-in goes to the keychain (iOS) or keystore (Android).
 */
const isSecret = (key: string) => key.startsWith('__convexAuth');
/** names of the saved secrets; the keychain cannot list them, and it outlives the app on iOS */
const SECRETS = 'app:secrets';
const PLACE = 'app:place';
/** readable while the phone is locked too, as the system may reload the page then */
const LOCKED_TOO = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK };
/** come back to the same page if the system closed the app in the background a short while ago */
const RESUME_MS = 30 * 60 * 1000;

const secretKeys = (): string[] => {
  try {
    const list: unknown = JSON.parse(Storage.getItemSync(SECRETS) ?? '[]');
    return Array.isArray(list) ? list.filter((k) => typeof k === 'string') : [];
  } catch {
    return [];
  }
};

export function readAll(): Record<string, string> {
  const all: Record<string, string> = {};
  for (const key of Storage.getAllKeysSync()) {
    if (key.startsWith('app:')) continue;
    const value = Storage.getItemSync(key);
    if (value !== null) all[key] = value;
  }
  for (const key of secretKeys()) {
    try {
      const value = SecureStore.getItem(key);
      if (value !== null) all[key] = value;
    } catch {
      // unreadable after a restore to another phone: you sign in again
    }
  }
  return all;
}

export function save(key: string, value: string | null) {
  if (!isSecret(key)) {
    if (value === null) Storage.removeItemSync(key);
    else Storage.setItemSync(key, value);
    return;
  }
  const keys = new Set(secretKeys());
  if (value === null) {
    void SecureStore.deleteItemAsync(key).catch(() => {});
    keys.delete(key);
  } else {
    SecureStore.setItem(key, value, LOCKED_TOO);
    keys.add(key);
  }
  Storage.setItemSync(SECRETS, JSON.stringify([...keys]));
}

export function savePlace(path: string) {
  try {
    Storage.setItemSync(PLACE, JSON.stringify({ path, at: Date.now() }));
  } catch {
    // the device is full: the app opens at the start next time
  }
}

export function lastPlace(): string {
  try {
    const p = JSON.parse(Storage.getItemSync(PLACE) ?? 'null') as { path?: unknown; at?: unknown } | null;
    if (typeof p?.path === 'string' && typeof p.at === 'number' && Math.abs(Date.now() - p.at) < RESUME_MS) return p.path;
  } catch {
    // start at the beginning
  }
  return '/';
}
