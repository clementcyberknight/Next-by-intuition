import * as Clipboard from 'expo-clipboard';

import { StorageKeys } from '@/services/storage/keys';
import { kv } from '@/services/storage/mmkv';

const CLEAR_DELAY_MS = 60_000;

export function shouldClearClipboard(): boolean {
  return kv.getBoolean(StorageKeys.clearClipboard) ?? true;
}

/**
 * Copies a secret, then wipes it from the clipboard a minute later — but only
 * if the clipboard still holds exactly what we put there.
 */
export async function copySecret(value: string): Promise<void> {
  await Clipboard.setStringAsync(value);

  if (!shouldClearClipboard()) return;

  setTimeout(() => {
    void (async () => {
      try {
        const current = await Clipboard.getStringAsync();
        if (current === value) await Clipboard.setStringAsync('');
      } catch {
        // Clipboard access can be denied; nothing to clean up.
      }
    })();
  }, CLEAR_DELAY_MS);
}
