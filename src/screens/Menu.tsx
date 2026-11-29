import React, { useEffect, useState } from 'react';
import { View, Pressable, TextInput, Alert, Switch } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C, F } from '../theme';
import { T, Btn, Field, Chip, Card, Screen, FoodThumb, Empty, Loading, LoadError, H1, Tag } from '../ui';
import { useStore } from '../store';
import { api } from '../api';
import { useLoad } from '../hooks';
import { rp } from '../format';
import type { FoodM } from './Home';

type MenuData = { counts: { Aktif: number; Habis: number; Nonaktif: number }; items: FoodM[] };
const TABS = ['Aktif', 'Habis', 'Nonaktif'] as const;

export function MenuList({ navigation }: any) {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Aktif'); const [q, setQ] = useState('');
  const { data, error, loading, reload } = useLoad<MenuData>(`/merchant/foods?q=${encodeURIComponent(q)}`);
  const list = data?.items.filter(f => f.status === tab) ?? [];
  return (
    <Screen tab onRefresh={reload} refreshing={false}>
      <H1 sub="Atur harga hemat, stok, dan waktu pengambilan.">Menu penyelamat hari ini</H1>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, height: 50, paddingHorizontal: 14, borderRadius: 16, backgroundColor: C.white, borderWidth: 1, borderColor: C.border, marginBottom: 12 }}>
        <Ionicons name="search" size={18} color={C.muted} /><TextInput value={q} onChangeText={setQ} placeholder="Cari nama makanan…" placeholderTextColor="#98A39C" style={{ flex: 1, fontFamily: F.r, color: C.text }} />
      </View>
      <View style={{ flexDirection: 'row', marginBottom: 12 }}>{TABS.map(t => <Chip key={t} label={`${t} (${data?.counts[t] ?? 0})`} active={tab === t} onPress={() => setTab(t)} />)}</View>
      {error && !data ? <LoadError message={error.message} onRetry={reload} /> : loading && !data ? <Loading /> : (data?.items.length ?? 0) === 0 && !q ? (
        <Empty icon="restaurant-outline" title="Belum ada menu" text="Tambahkan menu pertamamu agar pembeli bisa menemukan makanan hemat dari tokomu."><Btn label="+ Tambah menu pertama" onPress={() => navigation.navigate('MenuForm', {})} /></Empty>
      ) : <>
        {list.length === 0 ? <T c={C.muted} style={{ marginBottom: 14 }}>{q ? 'Menu tidak ditemukan.' : `Tidak ada menu berstatus ${tab.toLowerCase()}.`}</T> : list.map(f => (
          <Card key={f.id} style={{ flexDirection: 'row', gap: 12, padding: 10 }}>
            <FoodThumb tint={f.tint} size={72} badge={`${f.discount}%`} />
            <View style={{ flex: 1, justifyContent: 'center' }}>
              <T w="b" s={15} c={C.dark}>{f.name}</T>
              <T w="b" s={13} c={C.primary}>{rp(f.price)} · {f.stock} porsi</T>
              <T s={12} c={C.muted}>Ambil {f.pickupFrom}–{f.pickupTo}</T>
              <Pressable onPress={() => navigation.navigate(f.status === 'Habis' ? 'Restock' : 'MenuForm', { id: f.id })}><T w="b" s={13} c={C.primary} style={{ marginTop: 2 }}>{f.status === 'Habis' ? 'Tambah stok →' : 'Edit menu →'}</T></Pressable>
            </View>
          </Card>))}
        <Btn label="+ Tambah menu" onPress={() => navigation.navigate('MenuForm', {})} />
        <T s={12} c={C.muted}>Stok otomatis berkurang saat pesanan dibayar.</T>
      </>}
    </Screen>
  );
}

const hm = (s: string) => s.replace(':', '.');
export function MenuForm({ navigation, route }: any) {
  const id: string | undefined = route.params?.id;
  const { act, showToast } = useStore();
  const { data: cats } = useLoad<{ id: number; name: string }[]>('/merchant/categories');
  const [loaded, setLoaded] = useState(!id);
  const [f, setF] = useState({ name: '', description: '', categoryId: 0, originalPrice: '', price: '', stock: '', pickupFrom: '19.00', pickupTo: '21.00' });
  const [active, setActive] = useState(true); const [busy, setBusy] = useState(false);
  useEffect(() => { if (!id) return; api<FoodM>(`/merchant/foods/${id}`).then(m => { setF({ name: m.name, description: m.description, categoryId: m.categoryId, originalPrice: String(m.originalPrice), price: String(m.price), stock: String(m.stock), pickupFrom: m.pickupFrom, pickupTo: m.pickupTo }); setActive(m.active); setLoaded(true); }).catch(() => showToast('Gagal memuat menu', 'Coba lagi.', 'err')); }, [id]);
  useEffect(() => { if (cats && !f.categoryId && cats[0]) setF(s => ({ ...s, categoryId: cats[0].id })); }, [cats]);
  const set = (k: keyof typeof f) => (v: string) => setF(s => ({ ...s, [k]: v }));
  const num = (v: string) => Number(v.replace(/\D/g, ''));
  const pct = num(f.originalPrice) > 0 && num(f.price) > 0 && num(f.price) < num(f.originalPrice) ? Math.round((1 - num(f.price) / num(f.originalPrice)) * 100) : 0;
  const save = async () => {
    if (!f.name.trim()) return showToast('Nama menu kosong', 'Isi nama makanan.', 'warn');
    if (!(num(f.price) > 0) || num(f.price) >= num(f.originalPrice)) return showToast('Harga belum sesuai', 'Harga Savor harus lebih murah dari harga normal.', 'warn');
    setBusy(true);
    const body = { ...f, originalPrice: num(f.originalPrice), price: num(f.price), stock: num(f.stock) };
    const r = await act(async () => { const m = await api<FoodM>(id ? `/merchant/foods/${id}` : '/merchant/foods', { method: id ? 'PUT' : 'POST', body });
      if (id && m.active !== active) await api(`/merchant/foods/${id}/active`, { method: 'PUT', body: { active } }); return m; });
    setBusy(false);
    if (r) { showToast(id ? 'Menu diperbarui' : 'Menu ditambahkan', `${r.name} tampil di aplikasi pembeli setelah toko terverifikasi.`); navigation.goBack(); }
  };
  const del = () => Alert.alert('Hapus menu?', `${f.name} akan dihapus dari daftar. Riwayat pesanan tetap tersimpan.`, [{ text: 'Batal', style: 'cancel' }, { text: 'Hapus', style: 'destructive', onPress: async () => { if (await act(() => api(`/merchant/foods/${id}`, { method: 'DELETE' }))) { showToast('Menu dihapus', 'Menu sudah dihapus.', 'info'); navigation.goBack(); } } }]);
  if (!loaded) return <Screen title="Edit menu" onBack={() => navigation.goBack()}><Loading /></Screen>;
  return (
    <Screen title={id ? 'Edit menu' : 'Tambah menu'} onBack={() => navigation.goBack()}>
      <H1 sub={id ? 'Perbarui harga, stok, atau waktu pengambilan.' : 'Isi detail makanan yang ingin diselamatkan hari ini.'}>{id ? 'Edit menu' : 'Menu baru'}</H1>
      <Field label="Nama makanan" placeholder="Nasi + Ayam" value={f.name} onChangeText={set('name')} />
      <Field label="Deskripsi" placeholder="Ceritakan isi paket dan kondisinya" multiline value={f.description} onChangeText={set('description')} />
      <T w="s" s={13} c={C.dark} style={{ marginBottom: 6 }}>Kategori</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 8, marginBottom: 14 }}>{cats?.map(c => <Chip key={c.id} label={c.name} active={f.categoryId === c.id} onPress={() => setF(s => ({ ...s, categoryId: c.id }))} />)}</View>
      <Field label="Harga normal (Rp)" placeholder="25000" keyboardType="number-pad" value={f.originalPrice} onChangeText={set('originalPrice')} />
      <Field label="Harga Savor (Rp)" placeholder="12000" keyboardType="number-pad" value={f.price} onChangeText={set('price')} hint={pct ? `Hemat ${pct}% dari harga normal` : 'Harus lebih murah dari harga normal'} />
      <Field label="Stok (porsi)" placeholder="8" keyboardType="number-pad" value={f.stock} onChangeText={set('stock')} />
      <View style={{ flexDirection: 'row', gap: 12 }}><View style={{ flex: 1 }}><Field label="Ambil mulai" placeholder="19.00" value={f.pickupFrom} onChangeText={set('pickupFrom')} /></View><View style={{ flex: 1 }}><Field label="Ambil sampai" placeholder="21.00" value={f.pickupTo} onChangeText={set('pickupTo')} /></View></View>
      <Card tone="soft"><T s={12} c={C.muted}>Foto menu belum tersedia di versi ini. Kartu menu memakai warna latar otomatis.</T></Card>
      {id ? <Card style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><View style={{ flex: 1 }}><T w="b" c={C.dark}>Menu aktif</T><T s={12} c={C.muted}>Nonaktif = disembunyikan dari pembeli.</T></View><Switch value={active} onValueChange={setActive} trackColor={{ true: C.primary }} /></Card> : null}
      <Btn label={busy ? 'Menyimpan…' : id ? 'Simpan perubahan' : 'Simpan menu'} onPress={save} />
      {id ? <Btn kind="danger" label="Hapus menu" onPress={del} /> : null}
    </Screen>
  );
}

export function Restock({ navigation, route }: any) {
  const { act, showToast } = useStore();
  const { data: m, loading, error, reload } = useLoad<FoodM>(`/merchant/foods/${route.params.id}`);
  const [stock, setStock] = useState('');
  useEffect(() => { if (m && stock === '') setStock(m.stock === 0 ? '10' : String(m.stock)); }, [m]);
  if (error && !m) return <Screen title="Tambah stok" onBack={() => navigation.goBack()}><LoadError message={error.message} onRetry={reload} /></Screen>;
  if (loading || !m) return <Screen title="Tambah stok" onBack={() => navigation.goBack()}><Loading /></Screen>;
  const n = Number(stock.replace(/\D/g, ''));
  const save = async () => { if (n < 1) return showToast('Stok belum diisi', 'Masukkan jumlah porsi minimal 1.', 'warn'); if (await act(() => api(`/merchant/foods/${m.id}/stock`, { method: 'PUT', body: { stock: n, activate: true } }))) { showToast('Stok diperbarui', `${m.name} tersedia ${n} porsi.`); navigation.goBack(); } };
  const off = async () => { if (await act(() => api(`/merchant/foods/${m.id}/active`, { method: 'PUT', body: { active: false } }))) { showToast('Menu dinonaktifkan', `${m.name} disembunyikan dari pembeli.`, 'info'); navigation.goBack(); } };
  return (
    <Screen title="Tambah stok" onBack={() => navigation.goBack()}>
      <Tag tone="orange">Stok habis</Tag>
      <H1 sub="Tambahkan porsi agar menu bisa dipesan kembali.">{m.name}</H1>
      <Card style={{ flexDirection: 'row', gap: 12 }}><FoodThumb tint={m.tint} size={64} /><View style={{ justifyContent: 'center' }}><T w="b" c={C.dark}>{rp(m.price)}</T><T s={13} c={C.muted}>Stok saat ini: {m.stock} porsi</T></View></Card>
      <Field label="Stok baru (porsi)" keyboardType="number-pad" value={stock} onChangeText={setStock} />
      <View style={{ flexDirection: 'row', marginBottom: 16 }}>{[5, 10, 20].map(v => <Chip key={v} label={`${v} porsi`} active={n === v} onPress={() => setStock(String(v))} />)}</View>
      <Btn label="Simpan stok" onPress={save} />
      <Btn kind="outline" label="Nonaktifkan menu hari ini" onPress={off} />
    </Screen>
  );
}
