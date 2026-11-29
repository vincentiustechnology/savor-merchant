import React, { useEffect, useState } from 'react';
import { View, Pressable, Switch, Alert, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C, F } from '../theme';
import { T, Btn, Field, Chip, Card, Screen, ListRow, Tag, H1, Loading, LoadError } from '../ui';
import { useStore } from '../store';
import { api } from '../api';
import { useLoad } from '../hooks';
import { dmy } from '../format';

export function ShopHome({ navigation }: any) {
  const { me, refreshMe, act, logout, showToast } = useStore();
  useEffect(() => navigation.addListener('focus', () => { refreshMe(); }), [navigation]);
  if (!me) return <Screen tab><Loading /></Screen>;
  const closeToggle = (v: boolean) => {
    const go = async () => { if (await act(() => api('/merchant/shop/closed', { method: 'PUT', body: { closed: v } }))) { await refreshMe(); showToast(v ? 'Toko ditutup sementara' : 'Toko dibuka kembali', v ? 'Menumu disembunyikan dari pembeli.' : 'Menumu tampil lagi di aplikasi pembeli.', 'info'); } };
    v ? Alert.alert('Tutup toko sementara?', 'Menumu tidak akan tampil dan pembeli tidak bisa memesan sampai kamu membukanya kembali.', [{ text: 'Batal', style: 'cancel' }, { text: 'Tutup toko', style: 'destructive', onPress: go }]) : go();
  };
  const out = () => Alert.alert('Keluar dari akun?', 'Kamu perlu masuk kembali untuk mengelola toko.', [{ text: 'Batal', style: 'cancel' }, { text: 'Keluar', style: 'destructive', onPress: async () => { await logout(); navigation.getParent()?.reset({ index: 0, routes: [{ name: 'Login' }] }); } }]);
  const v = me.shop.verification;
  return (
    <Screen tab>
      <Card style={{ alignItems: 'center' }}>
        <View style={{ width: 76, height: 76, borderRadius: 24, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="storefront" size={36} color="#fff" /></View>
        <T w="b" s={22} c={C.dark} style={{ marginTop: 8 }}>{me.shop.name}</T><T s={13} c={C.muted}>{me.shop.category}</T>
        <View style={{ marginTop: 8 }}><Tag tone={v === 'verified' ? 'green' : v === 'rejected' ? 'red' : 'orange'}>{v === 'verified' ? '✓ Terverifikasi' : v === 'pending' ? 'Menunggu verifikasi' : v === 'needs_fix' ? 'Perlu perbaikan' : v === 'rejected' ? 'Ditolak' : 'Belum diverifikasi'}</Tag></View>
        <View style={{ flexDirection: 'row', alignSelf: 'stretch', justifyContent: 'space-around', marginTop: 6 }}>
          {[[me.stats.ratingCount ? `★ ${me.stats.rating.toFixed(1)}` : '–', `${me.stats.ratingCount} ulasan`], [String(me.stats.portionsSaved), 'Porsi terselamatkan'], [dmy(me.stats.joinedAt), 'Bergabung']].map(([a, b]) => <View key={b} style={{ alignItems: 'center' }}><T w="b" s={15} c={C.primary}>{a}</T><T s={11} c={C.muted}>{b}</T></View>)}
        </View>
      </Card>
      {v !== 'verified' ? <Btn label={v === 'draft' ? 'Lengkapi dokumen usaha' : 'Lihat status verifikasi'} onPress={() => navigation.navigate(v === 'draft' ? 'Docs' : 'Verify')} /> : null}
      <Card style={{ paddingVertical: 4 }}>
        <ListRow icon="create-outline" label="Informasi toko" onPress={() => navigation.navigate('EditShop')} />
        <ListRow icon="time-outline" label="Jam operasional" onPress={() => navigation.navigate('Hours')} />
        <ListRow icon="card-outline" label="Rekening pencairan" onPress={() => navigation.navigate('Bank')} />
        <ListRow icon="notifications-outline" label="Notifikasi" onPress={() => navigation.navigate('Notifications')} />
        <ListRow icon="help-circle-outline" label="Bantuan merchant" onPress={() => navigation.navigate('Help')} />
        <ListRow icon="document-text-outline" label="Syarat Mitra Savor" onPress={() => navigation.navigate('Terms')} />
        <ListRow icon="shield-checkmark-outline" label="Kebijakan privasi" onPress={() => navigation.navigate('Privacy')} />
        <ListRow icon="lock-closed-outline" label="Privasi dan data saya" onPress={() => navigation.navigate('PrivacyData')} />
      </Card>
      <Card style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}><T w="b" c={C.dark}>Tutup toko sementara</T><T s={12} c={C.muted}>Sembunyikan menu dari pembeli.</T></View>
        <Switch value={me.shop.tempClosed} onValueChange={closeToggle} trackColor={{ true: C.orange }} disabled={v !== 'verified'} />
      </Card>
      <Btn kind="outline" label="Keluar" onPress={out} />
    </Screen>
  );
}

export function EditShop({ navigation }: any) {
  const { me, act, refreshMe } = useStore();
  const { data: cats } = useLoad<string[]>('/merchant/shop-categories');
  const s = me!.shop;
  const [f, setF] = useState({ name: s.name, category: s.category, description: s.description, address: s.address, pickupNote: s.pickupNote, whatsapp: s.whatsapp, email: s.email });
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF(x => ({ ...x, [k]: v }));
  const save = async () => {
    setBusy(true); const r = await act(() => api('/merchant/shop', { method: 'PUT', body: f })); setBusy(false);
    if (r) { await refreshMe(); navigation.replace('Result', { title: 'Informasi toko', tag: '✓ Tersimpan', heading: 'Informasi toko diperbarui', icon: 'checkmark-circle', text: 'Perubahan langsung tampil di aplikasi pembeli.',
      rows: [['Nama toko', f.name], ['Kategori', f.category], ['WhatsApp', f.whatsapp]], primary: { label: 'Kembali ke toko', name: 'Main', params: { screen: 'Toko' }, reset: true } }); }
  };
  return (
    <Screen title="Informasi toko" onBack={() => navigation.goBack()}>
      <H1 sub="Data ini tampil di profil toko untuk pembeli.">Ubah informasi toko</H1>
      <Field label="Nama toko" value={f.name} onChangeText={set('name')} />
      <T w="s" s={13} c={C.dark} style={{ marginBottom: 6 }}>Kategori usaha</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 8, marginBottom: 14 }}>{cats?.map(c => <Chip key={c} label={c} active={f.category === c} onPress={() => setF(x => ({ ...x, category: c }))} />)}</View>
      <Field label="Deskripsi toko" multiline value={f.description} onChangeText={set('description')} />
      <Field label="Alamat toko" multiline value={f.address} onChangeText={set('address')} />
      <Field label="Petunjuk pengambilan" placeholder="Mis. ambil di kasir" value={f.pickupNote} onChangeText={set('pickupNote')} />
      <Field label="Nomor WhatsApp" keyboardType="phone-pad" value={f.whatsapp} onChangeText={set('whatsapp')} />
      <Field label="Email toko" autoCapitalize="none" keyboardType="email-address" value={f.email} onChangeText={set('email')} />
      <Btn label={busy ? 'Menyimpan…' : 'Simpan perubahan'} onPress={save} disabled={busy} />
    </Screen>
  );
}

type Day = { weekday: number; name: string; isOpen: boolean; from: string; to: string };
export function Hours({ navigation }: any) {
  const { act, showToast, refreshMe } = useStore();
  const { data, error, loading, reload } = useLoad<Day[]>('/merchant/hours');
  const [days, setDays] = useState<Day[] | null>(null);
  useEffect(() => { if (data && !days) setDays(data); }, [data]);
  const upd = (i: number, p: Partial<Day>) => setDays(d => d!.map((x, k) => (k === i ? { ...x, ...p } : x)));
  const save = async () => { if (await act(() => api('/merchant/hours', { method: 'PUT', body: { hours: days } }))) { await refreshMe(); showToast('Jam operasional disimpan', 'Perubahan jam tampil di profil tokomu.'); navigation.goBack(); } };
  if (error && !data) return <Screen title="Jam operasional" onBack={() => navigation.goBack()}><LoadError message={error.message} onRetry={reload} /></Screen>;
  if (!days) return <Screen title="Jam operasional" onBack={() => navigation.goBack()}><Loading /></Screen>;
  const box = { width: 72, height: 42, borderRadius: 12, borderWidth: 1, borderColor: C.border, backgroundColor: C.white, textAlign: 'center' as const, fontFamily: F.s, color: C.text };
  return (
    <Screen title="Jam operasional" onBack={() => navigation.goBack()}>
      <H1 sub="Atur jam pengambilan untuk tiap hari. Format jam HH.MM, contoh 19.00.">Jam operasional</H1>
      {days.map((d, i) => (
        <Card key={d.weekday} style={{ padding: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <T w="b" c={C.dark} style={{ width: 70 }}>{d.name}</T>
            {d.isOpen ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><TextInput style={box} value={d.from} onChangeText={t => upd(i, { from: t })} keyboardType="numbers-and-punctuation" /><T c={C.muted}>–</T><TextInput style={box} value={d.to} onChangeText={t => upd(i, { to: t })} keyboardType="numbers-and-punctuation" /></View> : <T c={C.muted} s={13}>Tutup</T>}
            <Switch value={d.isOpen} onValueChange={v => upd(i, { isOpen: v })} trackColor={{ true: C.primary }} />
          </View>
        </Card>))}
      <Btn label="Simpan jam operasional" onPress={save} />
    </Screen>
  );
}
