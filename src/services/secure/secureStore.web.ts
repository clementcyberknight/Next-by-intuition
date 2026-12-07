const PREFIX = 'next-secure:';

/**
 * Web preview fallback only. Native iOS/Android uses expo-secure-store backed
 * by Keychain / Keystore.
 */
export const secureStore = {
  async getItem(key: string): Promise<string | null> {
    try {
      return globalThis.localStorage?.getItem(PREFIX + key) ?? null;
    } catch {
      return null;
    }
  },
  async setItem(key: string, value: string): Promise<void> {
    try {
      globalThis.localStorage?.setItem(PREFIX + key, value);
    } catch {
      // no-op in restricted browsers
    }
  },
  async deleteItem(key: string): Promise<void> {
    try {
      globalThis.localStorage?.removeItem(PREFIX + key);
    } catch {
      // no-op
    }
  },
};
