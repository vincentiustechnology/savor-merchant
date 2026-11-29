import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import Constants from 'expo-constants';

let BASE = '';
let TOKEN: string | null = null;
let onUnauthorized: (() => void) | null = null;
export const setUnauthorizedHandler = (fn: () => void) => { onUnauthorized = fn; };

const defaultUrl = () => {
  const env = process.env.EXPO_PUBLIC_API_URL;
  if (env) return env;
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  if (host && /^\d+\.\d+\.\d+\.\d+$/.test(host)) return `http://${host}:3000`; // mode LAN
  return 'http://localhost:3000'; // cocok untuk USB (adb reverse tcp:3000 tcp:3000)
};

/** Token login disimpan di Keychain (iOS) / Keystore (Android) lewat SecureStore, bukan penyimpanan biasa. */
export async function initApi() {
  const u = await AsyncStorage.getItem('m_api_url');
  BASE = (u || defaultUrl()).replace(/\/+$/, '');
  TOKEN = await SecureStore.getItemAsync('m_token').catch(() => null);
}
export const getBase = () => BASE;
export const getToken = () => TOKEN;
export async function setBase(u: string) { BASE = u.trim().replace(/\/+$/, ''); await AsyncStorage.setItem('m_api_url', BASE); }
export async function setToken(t: string | null) {
  TOKEN = t;
  if (t) await SecureStore.setItemAsync('m_token', t); else await SecureStore.deleteItemAsync('m_token').catch(() => {});
  AsyncStorage.removeItem('m_token').catch(() => {}); // hapus sisa token lama dari penyimpanan tidak aman
}

export class ApiError extends Error {
  status: number; code?: string; attemptsLeft?: number;
  constructor(message: string, status: number, code?: string, attemptsLeft?: number) { super(message); this.status = status; this.code = code; this.attemptsLeft = attemptsLeft; }
}

async function request(url: string, method: string, body?: unknown, token?: string | null) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), 10000);
  try {
    const res = await fetch(url, {
      method, signal: c.signal,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new ApiError(json.error || 'Terjadi kesalahan di server.', res.status, json.code, json.attemptsLeft);
    return json;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError('Tidak dapat terhubung ke server. Periksa koneksi dan alamat server.', 0);
  } finally { clearTimeout(t); }
}

/** Panggil API. Path relatif terhadap /api, mis. api('/merchant/me'). */
export async function api<T>(path: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  try { return (await request(BASE + '/api' + path, opts.method ?? 'GET', opts.body, TOKEN)) as T; }
  catch (e) { if (e instanceof ApiError && e.status === 401 && TOKEN && onUnauthorized) onUnauthorized(); throw e; }
}
export const ping = async (url: string) => { await request(url.trim().replace(/\/+$/, '') + '/api/health', 'GET'); };
export const enc = encodeURIComponent;
