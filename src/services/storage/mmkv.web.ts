import type { KVStore } from './types';

const PREFIX = 'next:';

function read(key: string): string | null {
  try {
    return globalThis.localStorage?.getItem(PREFIX + key) ?? null;
  } catch {
    return null;
  }
}

/** Web preview fallback. Native builds use the MMKV implementation. */
export const kv: KVStore = {
  getString: (key) => read(key) ?? undefined,
  set: (key, value) => {
    try {
      globalThis.localStorage?.setItem(PREFIX + key, String(value));
    } catch {
      // Storage can be unavailable in private browsing; the app still works
      // for the current session.
    }
  },
  getNumber: (key) => {
    const value = read(key);
    if (value === null) return undefined;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  },
  getBoolean: (key) => {
    const value = read(key);
    if (value === null) return undefined;
    return value === 'true';
  },
  remove: (key) => {
    try {
      globalThis.localStorage?.removeItem(PREFIX + key);
    } catch {
      // no-op
    }
  },
  getAllKeys: () => {
    try {
      return Object.keys(globalThis.localStorage ?? {})
        .filter((key) => key.startsWith(PREFIX))
        .map((key) => key.slice(PREFIX.length));
    } catch {
      return [];
    }
  },
};
