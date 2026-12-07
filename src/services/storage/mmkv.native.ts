import { createMMKV } from 'react-native-mmkv';

import type { KVStore } from './types';

/**
 * MMKV is the single source of truth for non-secret app state on device.
 * Secret key material lives in expo-secure-store instead.
 */
const storage = createMMKV({ id: 'next' });

export const kv: KVStore = {
  getString: (key) => storage.getString(key),
  set: (key, value) => storage.set(key, value),
  getNumber: (key) => storage.getNumber(key),
  getBoolean: (key) => storage.getBoolean(key),
  remove: (key) => {
    storage.remove(key);
  },
  getAllKeys: () => storage.getAllKeys(),
};
