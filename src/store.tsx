import React, { createContext, useContext, useRef, useState, ReactNode } from 'react';
import { api, ApiError, initApi, setToken, getToken } from './api';

export type Verification = 'draft' | 'pending' | 'needs_fix' | 'verified' | 'rejected';
export type Me = {
  user: { name: string; email: string; phone: string; role: string };
  legal: { version: string; required: string[] };
  shop: { id: string; name: string; category: string; description: string; address: string; pickupNote: string; whatsapp: string; email: string; tempClosed: boolean; verification: Verification };
  today: { state: 'not_verified' | 'temp_closed' | 'closed_today' | 'outside_hours' | 'open'; until?: string; from?: string };
  unread: number;
  stats: { rating: number; ratingCount: number; portionsSaved: number; joinedAt: string };
  profile: { ktpName: string | null; nikMasked: string | null; hasKtp: boolean; hasNib: boolean; hasShopPhoto: boolean; nibNo: string | null; submissionNo: string | null; submittedAt: string | null;
    notes: { title: string; detail: string }[]; bank: { name: string; accountMasked: string; holder: string } | null; notifEnabled: boolean };
};
export type ToastKind = 'ok' | 'info' | 'err' | 'warn';
type Session = 'ok' | 'consent' | 'none' | 'offline';

type S = {
  me: Me | null; refreshMe: () => Promise<Me | null>;
  pending: number; setPending: (n: number) => void;
  restore: () => Promise<Session>;
  login: (email: string, password: string) => Promise<false | 'ok' | 'consent'>;
  register: (d: { ownerName: string; shopName: string; email: string; whatsapp: string; address: string; password: string; consent: Record<string, boolean> }) => Promise<boolean>;
  logout: () => Promise<void>; logoutAll: () => Promise<void>;
  acceptConsents: (consent: Record<string, boolean>) => Promise<boolean>;
  exportData: (password: string) => Promise<object | null>; deleteAccount: (password: string) => Promise<boolean>;
  act: <T,>(fn: () => Promise<T>) => Promise<T | null>;
  toast: { title: string; msg: string; kind: ToastKind } | null; showToast: (title: string, msg: string, kind?: ToastKind) => void;
};
const Ctx = createContext<S>(null as unknown as S);
export const useStore = () => useContext(Ctx);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [pending, setPending] = useState(0);
  const [toast, setToast] = useState<S['toast']>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const showToast = (title: string, msg: string, kind: ToastKind = 'ok') => {
    setToast({ title, msg, kind }); if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 3000);
  };
  /** Jalankan aksi API; jika gagal tampilkan toast dan kembalikan null. */
  async function act<T>(fn: () => Promise<T>): Promise<T | null> {
    try { return await fn(); } catch (e) {
      const err = e instanceof ApiError ? e : null;
      showToast(err?.status === 0 ? 'Tidak ada koneksi' : 'Gagal', err?.message ?? 'Terjadi kesalahan. Coba lagi.', 'err');
      return null;
    }
  }
  async function refreshMe() { try { const m = await api<Me>('/merchant/me'); setMe(m); return m; } catch { return null; } }
  async function restore(): Promise<Session> {
    await initApi();
    if (!getToken()) return 'none';
    try { const m = await api<Me>('/merchant/me'); setMe(m); return m.legal.required.length ? 'consent' : 'ok'; } catch (e) {
      if (e instanceof ApiError && (e.status === 401 || e.status === 403)) { await setToken(null); return 'none'; }
      return 'offline';
    }
  }
  const afterAuth = async (token: string) => { await setToken(token); const m = await refreshMe(); if (!m) await setToken(null); return m; };
  const login = async (email: string, password: string): Promise<false | 'ok' | 'consent'> => {
    const r = await act(() => api<{ token: string; user: { role: string } }>('/auth/login', { method: 'POST', body: { email, password } }));
    if (!r) return false;
    if (r.user.role !== 'merchant') {
      // sesi dibuat server untuk akun pembeli; cabut lagi karena aplikasi ini hanya untuk merchant
      await setToken(r.token); try { await api('/auth/logout', { method: 'POST' }); } catch { /* abaikan */ } await setToken(null);
      showToast('Bukan akun merchant', 'Akun ini terdaftar sebagai pembeli. Gunakan aplikasi Savor untuk pembeli.', 'warn'); return false;
    }
    const m = await afterAuth(r.token);
    return m ? (m.legal.required.length ? 'consent' : 'ok') : false;
  };
  const register = async (d: Parameters<S['register']>[0]) => {
    const r = await act(() => api<{ token: string }>('/merchant/register', { method: 'POST', body: d }));
    return r ? !!(await afterAuth(r.token)) : false;
  };
  const clearLocal = async () => { await setToken(null); setMe(null); setPending(0); };
  const logout = async () => { if (getToken()) { try { await api('/auth/logout', { method: 'POST' }); } catch { /* tetap keluar di perangkat ini */ } } await clearLocal(); };
  const logoutAll = async () => { try { await api('/auth/logout-all', { method: 'POST' }); } catch { /* abaikan */ } await clearLocal(); };
  const acceptConsents = async (consent: Record<string, boolean>) => { const r = await act(() => api('/me/consents', { method: 'POST', body: { consent } })); if (r) await refreshMe(); return !!r; };
  const exportData = (password: string) => act(() => api<object>('/me/export', { method: 'POST', body: { password } }));
  const deleteAccount = async (password: string) => { const r = await act(() => api('/me', { method: 'DELETE', body: { password } })); if (r) await clearLocal(); return !!r; };

  return <Ctx.Provider value={{ me, refreshMe, pending, setPending, restore, login, register, logout, logoutAll, acceptConsents, exportData, deleteAccount, act, toast, showToast }}>{children}</Ctx.Provider>;
}
