import React, { useEffect, useState } from 'react';
import { View, Pressable, TextInput, Linking, Alert, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C } from '../theme';
import { T, Btn, Field, Chip, Card, Row, Screen, Empty, Loading, LoadError, H1, Tag, Radio } from '../ui';
import { useStore } from '../store';
import { api, enc, ApiError } from '../api';
import { useLoad } from '../hooks';
import { rp, hhmm, dmyHm, itemsText } from '../format';

type Item = { name: string; qty: number; price: number };
type Stage = 'baru' | 'disiapkan' | 'siap' | 'selesai' | 'ditolak' | 'dibatalkan' | 'tidak_diambil';
type O = { no: string; stage: Stage; customer: string; total: number; createdAt: string; updatedAt: string; items: Item[]; paid: boolean; cod: boolean; pickup: string };
type Detail = O & { canContact: boolean; note: string; reason: string | null; events: { label: string; note: string | null; at: string }[]; earnings: { gross: number; fee: number; net: number } | null };
type List = { counts: Record<'baru' | 'disiapkan' | 'siap' | 'selesai' | 'dibatalkan', number>; items: O[]; open: { state: string } };

const STAGE: Record<Stage, [string, 'green' | 'orange' | 'red' | 'blue']> = { baru: ['Baru', 'orange'], disiapkan: ['Disiapkan', 'blue'], siap: ['Siap diambil', 'green'], selesai: ['Selesai', 'green'], ditolak: ['Ditolak', 'red'], dibatalkan: ['Dibatalkan', 'red'], tidak_diambil: ['Tidak diambil', 'orange'] };
const TABS = [['baru', 'Baru'], ['disiapkan', 'Disiapkan'], ['siap', 'Siap'], ['selesai', 'Selesai'], ['dibatalkan', 'Dibatalkan']] as const;
const toOrders = (nav: any) => nav.navigate('Main', { screen: 'Pesanan' });

export function OrdersList({ navigation }: any) {
  const { act, setPending, showToast } = useStore();
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('baru');
  const { data, error, loading, reload } = useLoad<List>(`/merchant/orders?tab=${tab}`, 8000);
  useEffect(() => { if (data) setPending(data.counts.baru); }, [data]);
  const quick = async (o: O, action: 'accept' | 'ready') => { if (await act(() => api(`/merchant/orders/${enc(o.no)}/${action}`, { method: 'POST' }))) { showToast(action === 'accept' ? 'Pesanan diterima' : 'Siap diambil', `${o.no} · ${o.customer}`); reload(); } };
  const empty: Record<string, [string, string]> = { baru: ['Belum ada pesanan baru', 'Pesanan yang sudah dibayar pembeli akan muncul di sini.'], disiapkan: ['Tidak ada pesanan disiapkan', 'Pesanan yang kamu terima akan tampil di sini.'], siap: ['Tidak ada pesanan siap diambil', 'Pesanan yang siap menunggu pelanggan tampil di sini.'], selesai: ['Belum ada pesanan selesai hari ini', 'Pesanan yang sudah diserahkan tampil di sini.'], dibatalkan: ['Tidak ada pesanan dibatalkan hari ini', 'Pesanan ditolak, dibatalkan, atau tidak diambil tampil di sini.'] };
  return (
    <Screen tab onRefresh={reload} refreshing={false}>
      <H1 sub="Pesanan diperbarui otomatis tiap beberapa detik.">Pesanan masuk</H1>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12, flexGrow: 0 }}>{TABS.map(([k, l]) => <Chip key={k} label={`${l} (${data?.counts[k] ?? 0})`} active={tab === k} onPress={() => setTab(k)} />)}</ScrollView>
      {error && !data ? <LoadError message={error.message} onRetry={reload} /> : loading && !data ? <Loading text="Memuat pesanan…" /> : data && data.items.length === 0 ? (
        <Empty icon="receipt-outline" title={empty[tab][0]} text={empty[tab][1]}>{tab === 'baru' && data.open.state !== 'open' ? <Card tone="orange"><T s={13} c="#8A5412">Tokomu sedang tidak berstatus buka. Cek jam operasional agar pembeli bisa menemukan menumu.</T></Card> : null}</Empty>
      ) : data?.items.map(o => {
        const [label, tone] = STAGE[o.stage];
        return (
          <Pressable key={o.no} onPress={() => navigation.navigate('OrderDetail', { no: o.no })}>
            <Card>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}><T w="b" c={C.dark}>{o.no}</T><Tag tone={tone}>{label}</Tag></View>
              <T w="s" c={C.dark}>{o.customer}</T>
              <T s={13} c={C.muted} style={{ marginVertical: 2 }}>{itemsText(o.items)}</T>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginVertical: 6 }}><T w="b" c={C.primary}>{rp(o.total)}</T><T s={12} c={C.muted}>{o.cod ? 'Bayar di tempat' : 'Sudah dibayar'} · {hhmm(o.createdAt)}</T></View>
              {o.stage === 'baru' ? <View style={{ flexDirection: 'row', gap: 10 }}><Btn kind="outline" label="Tolak" style={{ flex: 1, height: 44, marginBottom: 0 }} onPress={() => navigation.navigate('CancelReason', { no: o.no, kind: 'reject' })} /><Btn label="Terima" style={{ flex: 1.4, height: 44, marginBottom: 0 }} onPress={() => quick(o, 'accept')} /></View> : null}
              {o.stage === 'disiapkan' ? <Btn label="Tandai siap diambil" style={{ height: 44, marginBottom: 0 }} onPress={() => quick(o, 'ready')} /> : null}
              {o.stage === 'siap' ? <Btn label="Verifikasi kode pengambilan" style={{ height: 44, marginBottom: 0 }} onPress={() => navigation.navigate('VerifyCode', { no: o.no })} /> : null}
            </Card>
          </Pressable>);
      })}
    </Screen>
  );
}

const callPhone = (phone: string) => { const url = 'tel:' + phone.replace(/[^\d+]/g, ''); Linking.canOpenURL(url).then(ok => (ok ? Linking.openURL(url) : Alert.alert('Hubungi pelanggan', `Nomor pelanggan: ${phone}`))).catch(() => Alert.alert('Hubungi pelanggan', `Nomor pelanggan: ${phone}`)); };
const EVENT_LABEL: Record<string, string> = { Berlangsung: 'Pesanan masuk', 'Pesanan diterima': 'Pesanan diterima', 'Siap diambil': 'Siap diambil', 'Pesanan diserahkan': 'Pesanan diserahkan', 'Diambil pembeli (demo)': 'Pesanan diserahkan', 'Ditolak merchant': 'Ditolak', 'Dibatalkan merchant': 'Dibatalkan', 'Pelanggan tidak datang': 'Pelanggan tidak datang' };

export function OrderDetail({ navigation, route }: any) {
  const { act, showToast } = useStore();
  const no: string = route.params.no;
  const { data: d, error, loading, reload } = useLoad<Detail>(`/merchant/orders/${enc(no)}`, 8000);
  const contact = async () => { const r = await act(() => api<{ phone: string }>(`/merchant/orders/${enc(no)}/contact`)); if (r) callPhone(r.phone); };
  if (error && !d) return <Screen title="Detail pesanan" onBack={() => navigation.goBack()}><LoadError message={error.message} onRetry={reload} /></Screen>;
  if (loading && !d) return <Screen title="Detail pesanan" onBack={() => navigation.goBack()}><Loading /></Screen>;
  if (!d) return null;
  const [label, tone] = STAGE[d.stage];
  const move = async (action: 'accept' | 'ready') => { if (await act(() => api(`/merchant/orders/${enc(no)}/${action}`, { method: 'POST' }))) { showToast(action === 'accept' ? 'Pesanan diterima' : 'Siap diambil', action === 'accept' ? 'Mulai siapkan pesanan.' : 'Pelanggan bisa mengambil pesanan.'); reload(); } };
  const footer = d.stage === 'baru' ? <View style={{ flexDirection: 'row', gap: 10 }}><Btn kind="outline" label="Tolak pesanan" style={{ flex: 1 }} onPress={() => navigation.navigate('CancelReason', { no, kind: 'reject' })} /><Btn label="Terima & siapkan" style={{ flex: 1.4 }} onPress={() => move('accept')} /></View>
    : d.stage === 'disiapkan' ? <><Btn label="Tandai siap diambil" onPress={() => move('ready')} /><Btn kind="ghost" label="Batalkan pesanan" onPress={() => navigation.navigate('CancelReason', { no, kind: 'cancel' })} style={{ marginBottom: 4 }} /></>
    : d.stage === 'siap' ? <><Btn label="Verifikasi kode pengambilan" onPress={() => navigation.navigate('VerifyCode', { no })} /><View style={{ flexDirection: 'row', gap: 10 }}><Btn kind="ghost" label="Batalkan" style={{ flex: 1, marginBottom: 4 }} onPress={() => navigation.navigate('CancelReason', { no, kind: 'cancel' })} /><Btn kind="ghost" label="Tidak datang?" style={{ flex: 1, marginBottom: 4 }} onPress={() => navigation.navigate('NoShow', { no })} /></View></> : undefined;
  return (
    <Screen title="Detail pesanan" onBack={() => navigation.goBack()} footer={footer} onRefresh={reload} refreshing={false}>
      <Tag tone={tone}>{label}</Tag>
      <H1 sub={`Masuk pukul ${hhmm(d.createdAt)} · ${d.cod ? 'Bayar di tempat' : 'Sudah dibayar'}`}>{d.no}</H1>
      <Card>
        <T w="b" s={16} c={C.dark}>{d.customer}</T>
        {d.canContact ? <Pressable onPress={contact} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 }}><Ionicons name="call-outline" size={16} color={C.primary} /><T w="b" s={13} c={C.primary}>Hubungi pelanggan</T></Pressable> : <T s={12} c={C.muted} style={{ marginTop: 4 }}>Kontak pelanggan hanya tersedia selama pesanan aktif.</T>}
      </Card>
      <Card>
        <T w="b" s={16} c={C.dark} style={{ marginBottom: 8 }}>Item pesanan</T>
        {d.items.map(i => <Row key={i.name} label={`${i.qty}× ${i.name}`} value={rp(i.price * i.qty)} />)}
        <View style={{ height: 1, backgroundColor: C.border, marginVertical: 8 }} /><Row label="Total penjualan" value={rp(d.total)} bold />
        <Row label="Waktu ambil" value={d.pickup} />
        {d.note ? <Row label="Catatan pembeli" value={d.note} /> : null}
      </Card>
      {d.earnings ? <Card tone="soft"><T w="b" c={C.dark} style={{ marginBottom: 8 }}>Pendapatan pesanan</T><Row label="Total penjualan" value={rp(d.earnings.gross)} /><Row label="Biaya layanan (5%)" value={`− ${rp(d.earnings.fee)}`} /><Row label="Pendapatan bersih" value={rp(d.earnings.net)} bold color={C.primary} /></Card> : null}
      {d.reason && ['ditolak', 'dibatalkan'].includes(d.stage) ? <Card tone="red"><T w="b" c="#A33A2E">Alasan</T><T s={13} c="#A33A2E">{d.reason}</T></Card> : null}
      {d.stage === 'tidak_diambil' ? <Card tone="orange"><T s={13} c="#8A5412">Pelanggan tidak datang sampai batas waktu pengambilan. Pesanan tidak dihitung sebagai pendapatan.</T></Card> : null}
      <Card>
        <T w="b" s={16} c={C.dark} style={{ marginBottom: 8 }}>Riwayat</T>
        {d.events.filter(e => e.label !== 'Menunggu pembayaran').map((e, i) => <View key={i} style={{ flexDirection: 'row', gap: 10, marginBottom: 6 }}><Ionicons name="checkmark-circle" size={18} color="#2E8B57" /><View style={{ flex: 1 }}><T w="s" s={13} c={C.dark}>{EVENT_LABEL[e.label] ?? e.label}</T>{e.note ? <T s={12} c={C.muted}>{e.note}</T> : null}</View><T s={12} c={C.muted}>{hhmm(e.at)}</T></View>)}
      </Card>
    </Screen>
  );
}

/** Alasan menolak (pesanan baru) atau membatalkan (pesanan yang sedang disiapkan). */
export function CancelReason({ navigation, route }: any) {
  const { no, kind } = route.params as { no: string; kind: 'reject' | 'cancel' };
  const reasons = kind === 'reject' ? ['Stok menu habis', 'Toko akan tutup', 'Tidak dapat menyiapkan pesanan', 'Alasan lainnya'] : ['Kendala operasional toko', 'Bahan tidak layak disajikan', 'Permintaan pelanggan', 'Alasan lainnya'];
  const [reason, setReason] = useState(reasons[0]); const [note, setNote] = useState('');
  const { showToast } = useStore();
  const next = () => { if (kind === 'cancel' && note.trim().length < 5) return showToast('Penjelasan wajib diisi', 'Jelaskan kendala minimal 5 karakter.', 'warn'); navigation.navigate('CancelConfirm', { no, kind, reason, note: note.trim() }); };
  return (
    <Screen title={kind === 'reject' ? 'Tolak pesanan' : 'Batalkan pesanan'} onBack={() => navigation.goBack()}>
      <Tag tone="red">{kind === 'reject' ? 'Tolak pesanan' : 'Batalkan pesanan'}</Tag>
      <H1 sub={kind === 'reject' ? 'Pilih alasan agar pembeli mendapat penjelasan yang jelas.' : 'Pesanan sedang disiapkan. Pembatalan akan diinformasikan kepada pembeli.'}>{no}</H1>
      <Radio options={reasons} value={reason} onChange={setReason} />
      <Field label={kind === 'reject' ? 'Catatan (opsional)' : 'Penjelasan *'} placeholder="Tulis keterangan singkat" multiline value={note} onChangeText={setNote} />
      {kind === 'reject' && reason === 'Stok menu habis' ? <Card tone="orange"><T s={12} c="#8A5412">Pastikan stok menu juga diperbarui agar tidak ada pesanan baru untuk menu yang habis.</T></Card> : null}
      <Btn label="Lanjut" onPress={next} />
    </Screen>
  );
}
export function CancelConfirm({ navigation, route }: any) {
  const { no, kind, reason, note } = route.params; const { act } = useStore(); const [busy, setBusy] = useState(false);
  const yes = async () => {
    setBusy(true); const r = await act(() => api(`/merchant/orders/${enc(no)}/${kind}`, { method: 'POST', body: { reason, note } })); setBusy(false);
    if (r) navigation.replace('Result', { title: kind === 'reject' ? 'Pesanan ditolak' : 'Pesanan dibatalkan', tag: kind === 'reject' ? 'Pesanan ditolak' : 'Pesanan dibatalkan', tone: 'red', heading: kind === 'reject' ? 'Pesanan berhasil ditolak' : 'Pesanan berhasil dibatalkan', icon: 'close-circle',
      text: 'Pembeli akan melihat status pesanan terbaru di aplikasinya.', rows: [['Nomor pesanan', no], ['Alasan', reason], ...(note ? [['Catatan', note] as [string, string]] : [])],
      notice: { title: 'Pengembalian dana', text: 'Jika pembeli sudah membayar, dana dikembalikan sesuai metode pembayaran.' }, primary: { label: 'Kembali ke pesanan', name: 'Main', params: { screen: 'Pesanan' }, reset: true } });
  };
  return (
    <Screen title="Konfirmasi" onBack={() => navigation.goBack()}>
      <Tag tone="red">Konfirmasi</Tag>
      <H1 sub="Tindakan ini tidak dapat dibatalkan.">{kind === 'reject' ? 'Tolak pesanan ini?' : 'Batalkan pesanan ini?'}</H1>
      <Card><Row label="Pesanan" value={no} bold /><Row label="Alasan" value={reason} />{note ? <Row label="Catatan" value={note} /> : null}</Card>
      <Btn kind="danger" label={busy ? 'Memproses…' : kind === 'reject' ? 'Ya, tolak pesanan' : 'Ya, batalkan pesanan'} onPress={yes} />
      <Btn kind="outline" label="Kembali" onPress={() => navigation.goBack()} />
    </Screen>
  );
}

export function VerifyCode({ navigation, route }: any) {
  const no: string = route.params.no; const { act } = useStore();
  const { data: d } = useLoad<Detail>(`/merchant/orders/${enc(no)}`);
  const [code, setCode] = useState(''); const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<{ kind: 'wrong' | 'already' | 'locked' | 'other'; msg: string } | null>(null);
  const ref = React.useRef<React.ComponentRef<typeof TextInput>>(null);
  const verify = async () => {
    if (code.length !== 6) return setRes({ kind: 'other', msg: 'Masukkan 6 digit kode pengambilan.' });
    setBusy(true);
    try {
      const r = await api<{ earnings: { gross: number; fee: number; net: number } }>(`/merchant/orders/${enc(no)}/verify`, { method: 'POST', body: { code } });
      navigation.replace('Result', { title: 'Pesanan selesai', tag: '✓ Pesanan selesai', heading: 'Pesanan berhasil diserahkan', icon: 'checkmark-circle', text: 'Kode pengambilan cocok. Terima kasih sudah ikut menyelamatkan makanan!',
        rows: [['Nomor pesanan', no], ['Total penjualan', rp(r.earnings.gross)], ['Biaya layanan (5%)', `− ${rp(r.earnings.fee)}`], ['Pendapatan bersih', rp(r.earnings.net)]],
        notice: { title: 'Saldo bertambah', text: `${rp(r.earnings.net)} sudah masuk ke saldo tokomu.` }, primary: { label: 'Lihat saldo', name: 'Main', params: { screen: 'Saldo' }, reset: true }, secondary: { label: 'Kembali ke pesanan', name: 'Main', params: { screen: 'Pesanan' }, reset: true } });
    } catch (e) {
      const err = e as ApiError;
      setRes(err.code === 'wrong_code' ? { kind: 'wrong', msg: `${err.message}${err.attemptsLeft !== undefined ? ` Sisa percobaan: ${err.attemptsLeft}.` : ''}` } : err.code === 'already_picked' ? { kind: 'already', msg: err.message } : err.code === 'locked' ? { kind: 'locked', msg: err.message } : { kind: 'other', msg: err.message });
    } finally { setBusy(false); }
  };
  return (
    <Screen title="Verifikasi kode" onBack={() => navigation.goBack()}>
      <Tag>Verifikasi pengambilan</Tag>
      <H1 sub="Minta pelanggan menunjukkan kode 6 digit dari detail pesanannya, lalu masukkan di sini.">{no}</H1>
      {d ? <Card><T w="b" c={C.dark}>{d.customer}</T><T s={13} c={C.muted}>{itemsText(d.items)}</T></Card> : null}
      <Pressable onPress={() => ref.current?.focus()} style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 14 }}>
        {[0, 1, 2, 3, 4, 5].map(k => <View key={k} style={{ width: 48, height: 58, borderRadius: 14, borderWidth: 1.5, borderColor: res?.kind === 'wrong' ? C.red : C.primary, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' }}><T w="b" s={22} c={C.dark}>{code[k] ?? ''}</T></View>)}
        <TextInput ref={ref} value={code} onChangeText={t => { setCode(t.replace(/\D/g, '').slice(0, 6)); setRes(null); }} keyboardType="number-pad" autoFocus style={{ position: 'absolute', opacity: 0, width: '100%', height: '100%' }} />
      </Pressable>
      {res ? <Card tone={res.kind === 'already' ? 'orange' : 'red'}><T w="b" c={res.kind === 'already' ? '#8A5412' : '#A33A2E'}>{res.kind === 'already' ? 'Pesanan sudah diambil' : res.kind === 'wrong' ? 'Kode tidak cocok' : res.kind === 'locked' ? 'Verifikasi dikunci' : 'Tidak bisa diverifikasi'}</T><T s={13} c={res.kind === 'already' ? '#8A5412' : '#A33A2E'} style={{ marginTop: 4 }}>{res.msg}</T></Card> : null}
      <Btn label={busy ? 'Memeriksa…' : 'Verifikasi kode'} onPress={verify} disabled={busy} />
      <Btn kind="outline" label="Kembali ke pesanan" onPress={() => navigation.goBack()} />
    </Screen>
  );
}

export function NoShow({ navigation, route }: any) {
  const no: string = route.params.no; const { act, showToast } = useStore();
  const { data: d } = useLoad<Detail>(`/merchant/orders/${enc(no)}`);
  const [note, setNote] = useState(''); const [ok, setOk] = useState(false); const [busy, setBusy] = useState(false);
  const send = async () => {
    if (note.trim().length < 5 || !ok) return showToast('Laporan belum lengkap', 'Isi catatan dan centang pernyataan konfirmasi.', 'warn');
    setBusy(true); const r = await act(() => api<{ report: string }>(`/merchant/orders/${enc(no)}/no-show`, { method: 'POST', body: { note: note.trim(), confirmed: true } })); setBusy(false);
    if (r) navigation.replace('Result', { title: 'Laporan terkirim', tag: 'Laporan terkirim', tone: 'orange', heading: 'Pelanggan tidak datang dilaporkan', icon: 'document-text', text: 'Tim Savor akan meninjau laporanmu.',
      rows: [['Laporan', r.report], ['Pesanan', no], ['Status pesanan', 'Tidak diambil']], notice: { title: 'Pendapatan', text: 'Pesanan yang tidak diambil tidak dihitung sebagai pendapatan.', tone: 'cream' }, primary: { label: 'Kembali ke pesanan', name: 'Main', params: { screen: 'Pesanan' }, reset: true } });
  };
  return (
    <Screen title="Pelanggan tidak datang" onBack={() => navigation.goBack()}>
      <Tag tone="orange">Laporan pelanggan</Tag>
      <H1 sub="Gunakan laporan ini hanya jika pelanggan tidak datang sampai batas waktu pengambilan.">{no}</H1>
      {d ? <Card><T w="b" c={C.dark}>{d.customer}</T><T s={13} c={C.muted}>{itemsText(d.items)}</T><T s={13} c={C.muted}>Waktu ambil: {d.pickup}</T></Card> : null}
      <Field label="Catatan laporan *" placeholder="Mis. sudah menunggu dan menghubungi pelanggan" multiline value={note} onChangeText={setNote} />
      <Pressable onPress={() => setOk(!ok)} style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}><Ionicons name={ok ? 'checkbox' : 'square-outline'} size={22} color={C.primary} /><T s={13} style={{ flex: 1 }}>Saya sudah menunggu sampai batas waktu pengambilan dan mencoba menghubungi pelanggan.</T></Pressable>
      <Btn label={busy ? 'Mengirim…' : 'Laporkan pelanggan tidak datang'} onPress={send} />
      <Btn kind="outline" label="Kembali" onPress={() => navigation.goBack()} />
    </Screen>
  );
}
