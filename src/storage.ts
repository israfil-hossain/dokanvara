import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

// expo-secure-store is unavailable on web (and can throw on native too).
// This wrapper never throws: web falls back to localStorage, native uses SecureStore.
const isWeb = Platform.OS === 'web';

export const storage = {
  async get(key: string): Promise<string | null> {
    try {
      return isWeb ? globalThis.localStorage?.getItem(key) ?? null : await SecureStore.getItemAsync(key);
    } catch {
      return null;
    }
  },
  async set(key: string, value: string): Promise<void> {
    try {
      if (isWeb) globalThis.localStorage?.setItem(key, value);
      else await SecureStore.setItemAsync(key, value);
    } catch {
      // storage unavailable (e.g. private browsing) — session just won't persist
    }
  },
  async del(key: string): Promise<void> {
    try {
      if (isWeb) globalThis.localStorage?.removeItem(key);
      else await SecureStore.deleteItemAsync(key);
    } catch {
      // ignore
    }
  },
};
