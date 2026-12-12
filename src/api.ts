import { Platform } from 'react-native';

// Dev fallback depends on platform: Android emulator reaches the host machine
// via 10.0.2.2, while iOS simulator / web use localhost. For a physical device,
// set EXPO_PUBLIC_API_URL to http://<LAN-IP>:4000 in .env (see .env.example).
const envUrl = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '');
export const API_BASE = envUrl || (Platform.OS === 'android' ? 'http://10.0.2.2:4000' : 'http://localhost:4000');

let token = '';
export const setToken = (t: string) => { token = t; };

export async function api(path: string, method = 'GET', body?: any) {
  let r: Response;
  try {
    r = await fetch(API_BASE + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error(`Cannot reach the API at ${API_BASE}. Is the backend running, and is EXPO_PUBLIC_API_URL correct?`);
  }
  const text = await r.text();
  let j: any = null;
  try { j = text ? JSON.parse(text) : null; } catch { /* non-JSON response */ }
  if (!r.ok) throw new Error(j?.error || j?.message || `Request failed (${r.status})`);
  return j;
}
