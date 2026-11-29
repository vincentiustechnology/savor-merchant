import React, { useEffect, useState } from 'react';
import { View, Pressable, Switch } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C } from '../theme';
import { T, Btn, Card, Row, Screen, IconBtn, Chip, FoodThumb, Empty, Loading, LoadError, Tag } from '../ui';
import { useStore } from '../store';
import { api, enc } from '../api';
import { useLoad } from '../hooks';
import { rp, hhmm, greeting, todayLong, firstName } from '../format';

export type FoodM = { id: string; name: string; description: string; categoryId: number; category: string; price: number; originalPrice: number; discount: number; stock: number; active: boolean; status: 'Aktif' | 'Habis' | 'Nonaktif'; pickupFrom: string; pickupTo: string; tint: string };
type Dash = { shopName: string; verification: string; open: { state: string; until?: string; from?: string }; today: { net: number; completed: number; portions: number }; pending: { count: number; latestAt: string | null }; menu: FoodM[]; unread: number };

export function Home({ navigation }: any) {
  const { me, act, refreshMe, setPending, showToast } = useStore();
  const { data: d, error, loading, reload } = useLoad<Dash>('/merchant/dashboard', 10000);
  useEffect(() => { if (d) setPending(d.pending.count); }, [d]);
  const tab = (s: string) => navigation.navigate('Main', { screen: s });
  const reopen = async () => { if (await act(() => api('/merchant/shop/closed', { method: 'PUT', body: { closed: false } }))) { await refreshMe(); showToast('Toko dibuka kembali', 'Menumu tampil lagi di aplikasi pembeli.'); reload(); } };

  const banner = () => {
    if (!d) return null;
    const v = d.verification, s = d.open.state;
    if (v !== 'verified') {
      const cfg: Record<string, [string, string, string, string]> = {
        draft: ['Lengkapi dokumen usaha', 'Toko belum bisa menerima pesanan sebelum diverifikasi.', 'Lengkapi dokumen', 'Docs'],
        pending: ['Dokumen sedang ditinjau', 'Hasil verifikasi dikirim lewat email dan notifikasi.', 'Lihat status', 'Verify'],
        needs_fix: ['Ada data yang perlu diperbaiki', 'Perbaiki data agar verifikasi dapat dilanjutkan.', 'Perbaiki data', 'Verify'],
        rejected: ['Pengajuan belum disetujui', 'Hubungi bantuan merchant untuk informasi lebih lanjut.', 'Lihat detail', 'Verify'],
      };
      const [t, x, cta, to] = cfg[v] ?? cfg.draft;
      return <Card tone="orange"><T w="b" s={16} c="#8A5412">{t}</T><T s={13} c="#8A5412" style={{ marginVertical: 4 }}>{x}</T><Pressable onPress={() => navigation.navigate(to)}><T w="b" c="#8A5412">{cta} →</T></Pressable></Card>;
    }
    if (s === 'open') return <Card tone="soft"><T w="b" s={17} c={C.dark}>Toko buka • Sampai {d.open.until}</T><T s={13} c={C.muted} style={{ marginVertical: 4 }}>Makananmu sudah bisa ditemukan pelanggan.</T><Pressable onPress={() => navigation.navigate('Hours')}><T w="b" c={C.primary}>Atur jam operasional →</T></Pressable></Card>;
    if (s === 'temp_closed') return <Card tone="orange"><T w="b" s={17} c="#8A5412">Toko tutup sementara</T><T s={13} c="#8A5412" style={{ marginVertical: 4 }}>Menumu disembunyikan dari pembeli.</T><Pressable onPress={reopen}><T w="b" c="#8A5412">Buka kembali →</T></Pressable></Card>;
    return <Card tone="cream"><T w="b" s={17} c={C.dark}>{s === 'outside_hours' ? `Di luar jam operasional (buka ${d.open.from})` : 'Toko libur hari ini'}</T><T s={13} c={C.muted} style={{ marginVertical: 4 }}>Pesanan baru tetap bisa masuk selama menu aktif.</T><Pressable onPress={() => navigation.navigate('Hours')}><T w="b" c={C.primary}>Atur jam operasional →</T></Pressable></Card>;
  };

  return (
    <Screen tab onRefresh={reload} refreshing={false}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <T w="b" s={18} c={C.primary}>Savor Merchant</T>
        <IconBtn name="notifications-outline" dot={(d?.unread ?? me?.unread ?? 0) > 0} onPress={() => navigation.navigate('Notifications')} />
      </View>
      {error && !d ? <LoadError message={error.message} onRetry={reload} /> : loading && !d ? <Loading /> : d ? <>
        <T w="b" s={24} c={C.dark}>{greeting()}, {firstName(me?.user.name ?? '')}!</T>
        <T s={13} c={C.muted} style={{ marginBottom: 14 }}>{d.shopName} · {todayLong()}</T>
        {banner()}
        <Card>
          <T w="b" s={16} c={C.dark} style={{ marginBottom: 10 }}>Ringkasan hari ini</T>
          <Row label="Pendapatan bersih" value={rp(d.today.net)} bold /><Row label="Pesanan selesai" value={`${d.today.completed} pesanan`} bold /><Row label="Makanan terselamatkan" value={`${d.today.portions} porsi`} bold />
        </Card>
        {d.pending.count > 0 ? (
          <Card tone="cream"><T w="b" s={17} c={C.dark}>{d.pending.count} pesanan perlu diproses</T><T s={13} c={C.muted} style={{ marginVertical: 4 }}>Pesanan terbaru masuk pukul {d.pending.latestAt ? hhmm(d.pending.latestAt) : '-'}.</T>
            <Btn label="Lihat pesanan masuk" onPress={() => tab('Pesanan')} style={{ marginTop: 8, marginBottom: 0 }} /></Card>
        ) : <Card tone="soft"><T w="b" c={C.dark}>Belum ada pesanan baru</T><T s={13} c={C.muted} style={{ marginTop: 4 }}>Pesanan yang sudah dibayar pembeli akan muncul di sini.</T></Card>}
        <T w="b" s={20} c={C.dark} style={{ marginVertical: 8 }}>Menu hari ini</T>
        {d.menu.length === 0 ? <T c={C.muted} style={{ marginBottom: 12 }}>Belum ada menu aktif. Tambahkan menu agar pembeli bisa memesan.</T> : d.menu.map(f => (
          <Pressable key={f.id} onPress={() => navigation.navigate('MenuForm', { id: f.id })}>
            <Card style={{ flexDirection: 'row', gap: 12, padding: 10 }}>
              <FoodThumb tint={f.tint} size={68} badge={`${f.discount}%`} />
              <View style={{ flex: 1, justifyContent: 'center' }}><T w="b" c={C.dark}>{f.name}</T><T s={13} c={C.muted}>{rp(f.price)} · Sisa {f.stock} porsi</T><T w="s" s={12} c={C.primary}>Aktif · Ambil {f.pickupFrom}–{f.pickupTo}</T></View>
            </Card>
          </Pressable>))}
        <Btn label="+ Tambah menu" onPress={() => navigation.navigate('MenuForm', {})} />
      </> : null}
    </Screen>
  );
}

type Notif = { id: string; type: 'order' | 'finance' | 'info'; title: string; body: string; read: boolean; at: string };
export function Notifications({ navigation }: any) {
  const { me, act, refreshMe } = useStore();
  const [tab, setTab] = useState<'Semua' | 'Pesanan' | 'Keuangan'>('Semua');
  const { data, error, loading, reload, setData } = useLoad<Notif[]>(`/merchant/notifications${tab === 'Pesanan' ? '?type=order' : tab === 'Keuangan' ? '?type=finance' : ''}`);
  const [on, setOn] = useState(me?.profile.notifEnabled ?? true);
  const markAll = async () => { if (await act(() => api('/merchant/notifications/read-all', { method: 'POST' }))) { setData(l => (l ?? []).map(n => ({ ...n, read: true })) as any); refreshMe(); } };
  const toggle = async (v: boolean) => { setOn(v); if (!(await act(() => api('/merchant/notifications/settings', { method: 'PUT', body: { enabled: v } })))) setOn(!v); else refreshMe(); };
  const icon = (t: string): keyof typeof Ionicons.glyphMap => (t === 'order' ? 'receipt-outline' : t === 'finance' ? 'wallet-outline' : 'information-circle-outline');
  return (
    <Screen title="Notifikasi" onBack={() => navigation.goBack()}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <View style={{ flexDirection: 'row' }}>{(['Semua', 'Pesanan', 'Keuangan'] as const).map(t => <Chip key={t} label={t} active={tab === t} onPress={() => setTab(t)} />)}</View>
      </View>
      <Pressable onPress={markAll} style={{ marginBottom: 6 }}><T w="b" s={13} c={C.primary}>Tandai semua dibaca</T></Pressable>
      {error && !data ? <LoadError message={error.message} onRetry={reload} /> : loading && !data ? <Loading /> : data && data.length === 0 ? <Empty icon="notifications-off-outline" title="Belum ada notifikasi" text="Kabar pesanan, saldo, dan verifikasi akan tampil di sini." /> :
        data?.map(n => (
          <View key={n.id} style={{ flexDirection: 'row', gap: 14, paddingVertical: 14, borderBottomWidth: 1, borderColor: C.border }}>
            <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: n.type === 'finance' ? C.orangeSoft : C.soft, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={icon(n.type)} size={21} color={n.type === 'finance' ? '#C26A12' : C.primary} /></View>
            <View style={{ flex: 1 }}><T w="b" c={C.dark}>{n.title}</T><T s={13} c={C.muted}>{n.body}</T><T s={12} c="#98A39C">{require('../format').dmyHm(n.at)}</T></View>
            {!n.read ? <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: C.orange, marginTop: 6 }} /> : null}
          </View>))}
      <Card style={{ marginTop: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}><T w="b" c={C.dark}>Notifikasi aktif</T><T s={12} c={C.muted}>Terima kabar pesanan baru dan saldo.</T></View>
        <Switch value={on} onValueChange={toggle} trackColor={{ true: C.primary }} />
      </Card>
    </Screen>
  );
}
