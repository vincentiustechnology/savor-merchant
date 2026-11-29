import React, { useState } from 'react';
import { View, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C } from '../theme';
import { T, Btn, Field, Chip, Card, Row, Screen, Empty, Loading, LoadError, H1, Tag } from '../ui';
import { useStore } from '../store';
import { api, enc, ApiError } from '../api';
import { useLoad } from '../hooks';
import { rp, hhmm, dmy, dmyHm } from '../format';

type Wallet = { balance: number; range: string; summary: { gross: number; fee: number; net: number; orders: number }; recent: { no: string; amount: number; at: string }[];
  bank: { name: string; accountMasked: string; holder: string } | null; rules: { min: number; fee: number } };
type Wd = { no: string; amount: number; fee: number; net: number; status: 'Diajukan' | 'Diproses' | 'Berhasil' | 'Gagal'; bankName: string; accountMasked: string; holder: string; failureReason: string | null; bankRef: string | null; createdAt: string; updatedAt: string; balance?: number };
const RANGES = [['today', 'Hari ini'], ['week', '7 hari'], ['month', 'Bulan ini']] as const;
const WD_TONE: Record<Wd['status'], 'orange' | 'blue' | 'green' | 'red'> = { Diajukan: 'orange', Diproses: 'blue', Berhasil: 'green', Gagal: 'red' };

export function WalletHome({ navigation }: any) {
  const [range, setRange] = useState<(typeof RANGES)[number][0]>('today');
  const { data: w, error, loading, reload } = useLoad<Wallet>(`/merchant/wallet?range=${range}`, 15000);
  return (
    <Screen tab onRefresh={reload} refreshing={false}>
      <H1 sub="Pendapatan bersih dari pesanan yang sudah diserahkan.">Saldo toko</H1>
      {error && !w ? <LoadError message={error.message} onRetry={reload} /> : loading && !w ? <Loading /> : w ? <>
        <Card tone="soft"><T s={13} c={C.muted}>Saldo dapat ditarik</T><T w="b" s={32} c={C.primary}>{rp(w.balance)}</T>
          <Btn label="Tarik saldo" onPress={() => navigation.navigate('Withdraw')} style={{ marginTop: 10 }} /><Btn kind="outline" label="Riwayat pencairan" onPress={() => navigation.navigate('WithdrawHistory')} style={{ marginBottom: 0 }} /></Card>
        <View style={{ flexDirection: 'row', marginBottom: 10 }}>{RANGES.map(([k, l]) => <Chip key={k} label={l} active={range === k} onPress={() => setRange(k)} />)}</View>
        <Card><T w="b" s={16} c={C.dark} style={{ marginBottom: 8 }}>Ringkasan pendapatan</T>
          <Row label="Penjualan bruto" value={rp(w.summary.gross)} /><Row label="Biaya layanan (5%)" value={`− ${rp(w.summary.fee)}`} /><Row label="Pendapatan bersih" value={rp(w.summary.net)} bold color={C.primary} /><Row label="Pesanan selesai" value={`${w.summary.orders} pesanan`} /></Card>
        <Card>
          <T w="b" s={16} c={C.dark} style={{ marginBottom: 6 }}>Rekening pencairan</T>
          {w.bank ? <><T w="s">{w.bank.name} · {w.bank.accountMasked}</T><T s={13} c={C.muted}>a.n. {w.bank.holder}</T></> : <T s={13} c={C.muted}>Belum ada rekening. Tambahkan rekening agar saldo bisa ditarik.</T>}
          <Pressable onPress={() => navigation.navigate('Bank')} style={{ marginTop: 8 }}><T w="b" c={C.primary}>{w.bank ? 'Ubah rekening →' : 'Tambah rekening →'}</T></Pressable>
        </Card>
        <T w="b" s={18} c={C.dark} style={{ marginBottom: 8 }}>Transaksi terbaru</T>
        {w.recent.length === 0 ? <T c={C.muted}>Belum ada transaksi. Pendapatan masuk setelah kode pengambilan diverifikasi.</T> : w.recent.map(t => (
          <View key={t.no} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderColor: C.border }}>
            <View><T w="s" c={C.dark}>{t.no}</T><T s={12} c={C.muted}>{dmyHm(t.at)}</T></View><T w="b" c={C.primary}>+ {rp(t.amount)}</T>
          </View>))}
      </> : null}
    </Screen>
  );
}

export function Withdraw({ navigation }: any) {
  const { showToast } = useStore();
  const { data: w, error, loading, reload } = useLoad<Wallet>('/merchant/wallet');
  const [amt, setAmt] = useState('');
  if (error && !w) return <Screen title="Tarik saldo" onBack={() => navigation.goBack()}><LoadError message={error.message} onRetry={reload} /></Screen>;
  if (loading || !w) return <Screen title="Tarik saldo" onBack={() => navigation.goBack()}><Loading /></Screen>;
  const n = Number(amt.replace(/\D/g, ''));
  const next = () => {
    if (!w.bank) return showToast('Rekening belum diisi', 'Tambahkan rekening pencairan terlebih dahulu.', 'warn');
    if (n < w.rules.min) return showToast('Nominal terlalu kecil', `Minimal penarikan ${rp(w.rules.min)}.`, 'warn');
    if (n > w.balance) return showToast('Saldo tidak mencukupi', `Saldo tersedia ${rp(w.balance)}.`, 'warn');
    navigation.navigate('WithdrawConfirm', { amount: n });
  };
  return (
    <Screen title="Tarik saldo" onBack={() => navigation.goBack()}>
      <Tag>Pencairan saldo</Tag>
      <H1 sub={`Saldo tersedia ${rp(w.balance)}`}>Berapa yang ingin ditarik?</H1>
      <Field label="Nominal penarikan (Rp)" placeholder={String(w.rules.min)} keyboardType="number-pad" value={amt} onChangeText={setAmt} hint={n >= w.rules.min ? `Diterima di rekening: ${rp(n - w.rules.fee)} (setelah biaya ${rp(w.rules.fee)})` : `Minimal ${rp(w.rules.min)} · biaya pencairan ${rp(w.rules.fee)}`} />
      <View style={{ flexDirection: 'row', marginBottom: 14 }}>
        {[50000, 100000].filter(v => v <= w.balance).map(v => <Chip key={v} label={rp(v)} active={n === v} onPress={() => setAmt(String(v))} />)}
        {w.balance >= w.rules.min ? <Chip label="Semua saldo" active={n === w.balance} onPress={() => setAmt(String(w.balance))} /> : null}
      </View>
      <Card><T w="b" c={C.dark}>Rekening tujuan</T>{w.bank ? <T s={13} c={C.muted}>{w.bank.name} · {w.bank.accountMasked} · a.n. {w.bank.holder}</T> : <T s={13} c={C.muted}>Belum ada rekening.</T>}
        <Pressable onPress={() => navigation.navigate('Bank')} style={{ marginTop: 6 }}><T w="b" c={C.primary}>{w.bank ? 'Ubah rekening →' : 'Tambah rekening →'}</T></Pressable></Card>
      <Btn label="Lanjut" onPress={next} />
    </Screen>
  );
}

export function WithdrawConfirm({ navigation, route }: any) {
  const amount: number = route.params.amount; const { act, showToast } = useStore(); const [busy, setBusy] = useState(false); const [pw, setPw] = useState('');
  const { data: w } = useLoad<Wallet>('/merchant/wallet');
  const submit = async () => {
    if (!pw) return showToast('Kata sandi diperlukan', 'Masukkan kata sandi akun untuk mengonfirmasi pencairan.', 'warn');
    setBusy(true);
    try { const r = await api<Wd>('/merchant/withdrawals', { method: 'POST', body: { amount, password: pw } }); navigation.replace('WithdrawStatus', { no: r.no }); }
    catch (e) { const err = e as ApiError; if (err.code === 'no_bank') navigation.replace('Bank'); else await act(() => Promise.reject(e)); }
    finally { setBusy(false); }
  };
  if (!w) return <Screen title="Konfirmasi" onBack={() => navigation.goBack()}><Loading /></Screen>;
  return (
    <Screen title="Konfirmasi pencairan" onBack={() => navigation.goBack()}>
      <Tag>Konfirmasi</Tag><H1 sub="Periksa kembali sebelum mengajukan.">Ajukan pencairan?</H1>
      <Card><Row label="Nominal penarikan" value={rp(amount)} bold /><Row label="Biaya pencairan" value={`− ${rp(w.rules.fee)}`} /><Row label="Diterima di rekening" value={rp(amount - w.rules.fee)} bold color={C.primary} />
        <View style={{ height: 1, backgroundColor: C.border, marginVertical: 8 }} /><Row label="Rekening tujuan" value={w.bank ? `${w.bank.name} ${w.bank.accountMasked}` : '-'} /><Row label="Atas nama" value={w.bank?.holder ?? '-'} /></Card>
      <Card tone="soft"><T w="b" c={C.dark}>Saldo ditahan</T><T s={13} c={C.muted} style={{ marginTop: 4 }}>{rp(amount)} ditahan sampai pencairan berhasil. Jika gagal, saldo dikembalikan penuh.</T></Card>
      <Field label="Kata sandi akun" secureTextEntry value={pw} onChangeText={setPw} hint="Konfirmasi diperlukan sebelum dana dikirim keluar." />
      <Btn label={busy ? 'Mengajukan…' : 'Ajukan pencairan'} onPress={submit} disabled={busy} />
      <Btn kind="outline" label="Kembali" onPress={() => navigation.goBack()} />
    </Screen>
  );
}

export function WithdrawStatus({ navigation, route }: any) {
  const no: string = route.params.no; const { act, showToast } = useStore();
  const { data: w, error, loading, reload } = useLoad<Wd>(`/merchant/withdrawals/${enc(no)}`, 6000);
  const dev = async (to: string) => { if (await act(() => api(`/merchant/dev/withdrawals/${enc(no)}/advance`, { method: 'POST', body: { to } }))) { reload(); if (to === 'Gagal') showToast('Pencairan gagal', 'Saldo dikembalikan penuh.', 'warn'); } };
  const back = () => navigation.navigate('Main', { screen: 'Saldo' });
  if (error && !w) return <Screen title="Status pencairan" onBack={back}><LoadError message={error.message} onRetry={reload} /></Screen>;
  if (loading || !w) return <Screen title="Status pencairan" onBack={back}><Loading /></Screen>;
  const head: Record<Wd['status'], [string, string]> = { Diajukan: ['Pengajuan diterima', 'Pengajuan pencairan sedang menunggu diproses.'], Diproses: ['Sedang diproses', 'Dana sedang dikirim ke rekening tujuan.'], Berhasil: ['Pencairan berhasil', 'Dana sudah dikirim ke rekeningmu.'], Gagal: ['Pencairan gagal', 'Saldo sudah dikembalikan penuh ke saldo tokomu.'] };
  const steps: [string, boolean][] = [['Pengajuan diterima', true], ['Sedang diproses', w.status !== 'Diajukan'], [w.status === 'Gagal' ? 'Gagal' : 'Berhasil', w.status === 'Berhasil' || w.status === 'Gagal']];
  return (
    <Screen title="Status pencairan" onBack={back}>
      <Tag tone={WD_TONE[w.status]}>{w.status}</Tag>
      <H1 sub={head[w.status][1]}>{head[w.status][0]}</H1>
      <Card><T w="b" s={16} c={C.dark}>{w.no}</T>
        <Row label="Nominal" value={rp(w.amount)} /><Row label="Biaya pencairan" value={`− ${rp(w.fee)}`} /><Row label="Diterima" value={rp(w.net)} bold color={C.primary} />
        <Row label="Rekening" value={`${w.bankName} ${w.accountMasked}`} /><Row label="Diajukan" value={dmyHm(w.createdAt)} />
        {w.bankRef ? <Row label="Referensi bank" value={w.bankRef} /> : null}{w.failureReason ? <Row label="Alasan" value={w.failureReason} color="#A33A2E" /> : null}</Card>
      <Card>{steps.map(([t, done]) => <View key={t} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 }}><Ionicons name={done ? 'checkmark-circle' : 'ellipse-outline'} size={20} color={done ? (t === 'Gagal' ? C.red : '#2E8B57') : '#B9C7BD'} /><T w={done ? 's' : 'r'} c={done ? C.dark : C.muted}>{t}</T></View>)}</Card>
      {w.status === 'Gagal' ? <Btn label="Ajukan ulang" onPress={() => navigation.replace('Withdraw')} /> : null}
      <Btn kind="outline" label="Riwayat pencairan" onPress={() => navigation.navigate('WithdrawHistory')} />
      <Btn kind="ghost" label="Periksa status terbaru" onPress={reload} />
      {__DEV__ && (w.status === 'Diajukan' || w.status === 'Diproses') ? <Card tone="orange"><T w="b" s={12} c="#8A5412" style={{ marginBottom: 8 }}>SIMULASI BANK (khusus development)</T>
        {w.status === 'Diajukan' ? <Btn label="Mulai proses" onPress={() => dev('Diproses')} style={{ height: 44, marginBottom: 0 }} /> : <><Btn label="Tandai berhasil" onPress={() => dev('Berhasil')} style={{ height: 44 }} /><Btn kind="outline" label="Tandai gagal" onPress={() => dev('Gagal')} style={{ height: 44, marginBottom: 0 }} /></>}</Card> : null}
    </Screen>
  );
}

export function WithdrawHistory({ navigation }: any) {
  const { data, error, loading, reload } = useLoad<Wd[]>('/merchant/withdrawals');
  const [f, setF] = useState<'Semua' | 'Diproses' | 'Berhasil' | 'Gagal'>('Semua');
  const list = (data ?? []).filter(w => f === 'Semua' || (f === 'Diproses' ? w.status === 'Diajukan' || w.status === 'Diproses' : w.status === f));
  return (
    <Screen title="Riwayat pencairan" onBack={() => navigation.goBack()}>
      <View style={{ flexDirection: 'row', marginBottom: 10 }}>{(['Semua', 'Diproses', 'Berhasil', 'Gagal'] as const).map(t => <Chip key={t} label={t} active={f === t} onPress={() => setF(t)} />)}</View>
      {error && !data ? <LoadError message={error.message} onRetry={reload} /> : loading && !data ? <Loading /> : list.length === 0 ? <Empty icon="wallet-outline" title="Belum ada pencairan" text="Pengajuan pencairan saldo akan tampil di sini." /> : list.map(w => (
        <Pressable key={w.no} onPress={() => navigation.navigate('WithdrawStatus', { no: w.no })}>
          <Card><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T w="b" c={C.dark}>{w.no}</T><Tag tone={WD_TONE[w.status]}>{w.status}</Tag></View>
            <T w="b" s={16} c={C.primary}>{rp(w.amount)}</T><T s={12} c={C.muted}>{dmy(w.createdAt)} · {w.bankName} {w.accountMasked}</T></Card>
        </Pressable>))}
    </Screen>
  );
}

export function Bank({ navigation }: any) {
  const { me, act, refreshMe } = useStore();
  const { data: banks } = useLoad<string[]>('/merchant/banks');
  const [bank, setBank] = useState(me?.profile.bank?.name ?? ''); const [no, setNo] = useState(''); const [holder, setHolder] = useState(me?.profile.bank?.holder ?? me?.user.name ?? '');
  const [pw, setPw] = useState(''); const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true); const r = await act(() => api<{ name: string; accountMasked: string; holder: string }>('/merchant/bank', { method: 'PUT', body: { bank, accountNo: no, holder, password: pw } })); setBusy(false);
    if (r) { await refreshMe(); navigation.replace('Result', { title: 'Rekening tersimpan', tag: '✓ Rekening diperbarui', heading: 'Rekening pencairan tersimpan', icon: 'card', rows: [['Bank', r.name], ['Nomor rekening', r.accountMasked], ['Atas nama', r.holder]],
      notice: { title: 'Pastikan data benar', text: 'Pencairan dikirim ke rekening ini. Nama pemilik sebaiknya sama dengan nama usaha atau pemilik toko.' }, primary: { label: 'Kembali ke saldo', name: 'Main', params: { screen: 'Saldo' }, reset: true } }); }
  };
  return (
    <Screen title="Rekening pencairan" onBack={() => navigation.goBack()}>
      <Tag>Rekening bank</Tag><H1 sub="Saldo toko akan dikirim ke rekening ini.">{me?.profile.bank ? 'Ubah rekening' : 'Tambah rekening'}</H1>
      <T w="s" s={13} c={C.dark} style={{ marginBottom: 6 }}>Bank</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 8, marginBottom: 14 }}>{banks?.map(b => <Chip key={b} label={b} active={bank === b} onPress={() => setBank(b)} />)}</View>
      {me?.profile.bank ? <Card tone="soft"><T s={13} c={C.muted}>Rekening saat ini: {me.profile.bank.name} {me.profile.bank.accountMasked}. Demi keamanan, masukkan ulang nomor rekening lengkap untuk mengubahnya.</T></Card> : null}
      <Field label="Nomor rekening" placeholder="Hanya angka" keyboardType="number-pad" value={no} onChangeText={t => setNo(t.replace(/\D/g, ''))} />
      <Field label="Nama pemilik rekening" value={holder} onChangeText={setHolder} />
      <Field label="Kata sandi akun" secureTextEntry value={pw} onChangeText={setPw} hint="Konfirmasi diperlukan untuk mengubah rekening pencairan." />
      <Btn label={busy ? 'Menyimpan…' : 'Simpan rekening'} onPress={save} disabled={busy} />
    </Screen>
  );
}
