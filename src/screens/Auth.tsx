import React, { useEffect, useRef, useState } from 'react';
import { View, Pressable, TextInput, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C, F } from '../theme';
import { T, Btn, Field, Screen, Tag, Card, Row, H1, Loading, LoadError, useCountdown, mmss } from '../ui';
import { useStore } from '../store';
import { api, getBase, setBase, ping } from '../api';
import { useLoad } from '../hooks';
import { firstName, dmyHm } from '../format';

const reset = (nav: any, name: string, params?: any) => nav.reset({ index: 0, routes: [{ name, params }] });

export function Splash({ navigation }: any) {
  const { restore, showToast } = useStore();
  useEffect(() => {
    let alive = true;
    (async () => {
      const [r] = await Promise.all([restore(), new Promise(res => setTimeout(res, 1200))]);
      if (!alive) return;
      if (r === 'offline') showToast('Server tidak terjangkau', 'Periksa alamat server lewat tautan di halaman masuk.', 'warn');
      reset(navigation, r === 'ok' ? 'Main' : r === 'consent' ? 'Consent' : 'Login');
    })();
    return () => { alive = false; };
  }, []);
  return (
    <Screen scroll={false}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <T w="b" s={44} c={C.primary}>Savor</T>
        <T w="b" s={16} c={C.dark} style={{ marginTop: 6 }}>Merchant</T>
      </View>
      <T c={C.muted} style={{ textAlign: 'center' }}>Partner baik untuk makanan baik.</T>
    </Screen>
  );
}

export function Login({ navigation }: any) {
  const { login, showToast } = useStore();
  const [email, setEmail] = useState(''); const [pw, setPw] = useState(''); const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (busy) return;
    if (!email.includes('@') || pw.length < 8) return showToast('Data belum lengkap', 'Isi email merchant dan kata sandi (minimal 8 karakter).', 'warn');
    setBusy(true); const res = await login(email.trim(), pw); setBusy(false);
    if (res) reset(navigation, res === 'consent' ? 'Consent' : 'Main');
  };
  return (
    <Screen>
      <T w="b" s={40} c={C.primary} style={{ marginTop: 10 }}>Savor</T>
      <T w="b" s={26} c={C.dark} style={{ marginVertical: 10 }}>{'Partner baik\nuntuk makanan baik.'}</T>
      <T c={C.muted} style={{ marginBottom: 16 }}>Kelola makanan berlebih, jangkau pelanggan, dan tumbuh bersama Savor.</T>
      <Tag>Khusus mitra merchant</Tag>
      <Field label="Email merchant" placeholder="nama@toko.id" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
      <Field label="Kata sandi" placeholder="••••••••" secureTextEntry value={pw} onChangeText={setPw} />
      <Pressable onPress={() => navigation.navigate('Forgot')} style={{ marginBottom: 16 }}><T w="b" s={13} c={C.primary}>Lupa kata sandi?</T></Pressable>
      <Btn label={busy ? 'Memproses…' : 'Masuk'} onPress={submit} />
      <Btn kind="outline" label="Daftar sebagai merchant" onPress={() => navigation.navigate('Register')} />
      <T s={12} c={C.muted} style={{ marginTop: 6 }}>Dengan masuk, kamu menyetujui Syarat dan Ketentuan serta Kebijakan Privasi Savor.</T>
      <Pressable onPress={() => navigation.navigate('Server')} style={{ marginTop: 22 }}><T s={12} c={C.muted} style={{ textAlign: 'center' }}>Atur alamat server (developer)</T></Pressable>
    </Screen>
  );
}

export function Register({ navigation }: any) {
  const { register, showToast } = useStore();
  const [f, setF] = useState({ ownerName: '', shopName: '', email: '', whatsapp: '', address: '', password: '' });
  const [busy, setBusy] = useState(false); const [agree, setAgree] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF(s => ({ ...s, [k]: v }));
  const submit = async () => {
    if (busy) return;
    if (!f.ownerName.trim() || !f.shopName.trim() || !f.address.trim()) return showToast('Data belum lengkap', 'Isi nama pemilik, nama toko, dan alamat toko.', 'warn');
    if (!f.email.includes('@') || f.whatsapp.replace(/\D/g, '').length < 9) return showToast('Kontak belum valid', 'Periksa email dan nomor WhatsApp.', 'warn');
    if (f.password.length < 8 || !/[A-Za-z]/.test(f.password) || !/\d/.test(f.password)) return showToast('Kata sandi belum kuat', 'Minimal 8 karakter, kombinasi huruf dan angka.', 'warn');
    if (!agree) return showToast('Persetujuan diperlukan', 'Setujui Syarat Mitra dan Kebijakan Privasi.', 'warn');
    setBusy(true); const ok = await register({ ...f, email: f.email.trim(), consent: { merchant_terms: true, privacy: true } }); setBusy(false);
    if (ok) reset(navigation, 'RegisterDone');
  };
  return (
    <Screen title="Daftar merchant" onBack={() => navigation.goBack()}>
      <H1 sub="Daftarkan akun pemilik dan informasi tokomu.">Mulai jadi mitra Savor</H1>
      <Field label="Nama pemilik" placeholder="Nama lengkap" value={f.ownerName} onChangeText={set('ownerName')} />
      <Field label="Nama toko" placeholder="Nama toko" value={f.shopName} onChangeText={set('shopName')} />
      <Field label="Email merchant" placeholder="nama@toko.id" autoCapitalize="none" keyboardType="email-address" value={f.email} onChangeText={set('email')} />
      <Field label="Nomor WhatsApp" placeholder="08xx xxxx xxxx" keyboardType="phone-pad" value={f.whatsapp} onChangeText={set('whatsapp')} />
      <Field label="Alamat toko" placeholder="Jl. …" multiline value={f.address} onChangeText={set('address')} />
      <Field label="Kata sandi" placeholder="Minimal 8 karakter" secureTextEntry value={f.password} onChangeText={set('password')} />
      <Pressable onPress={() => setAgree(!agree)} style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}><Ionicons name={agree ? 'checkbox' : 'square-outline'} size={22} color={C.primary} />
        <T s={13} style={{ flex: 1 }}>Saya menyetujui <T w="b" s={13} c={C.primary} onPress={() => navigation.navigate('Terms')}>Syarat dan Ketentuan Mitra</T> serta <T w="b" s={13} c={C.primary} onPress={() => navigation.navigate('Privacy')}>Kebijakan Privasi</T> Savor.</T></Pressable>
      <Btn label={busy ? 'Mendaftarkan…' : 'Daftarkan toko'} onPress={submit} />
      <Pressable onPress={() => navigation.goBack()}><T w="b" c={C.primary} style={{ textAlign: 'center' }}>Sudah punya akun? Masuk</T></Pressable>
    </Screen>
  );
}

export function RegisterDone({ navigation }: any) {
  const { me } = useStore();
  return (
    <Screen title="Pendaftaran berhasil">
      <Tag>✓ Akun berhasil dibuat</Tag>
      <H1 sub="Pendaftaran akun merchant berhasil. Lengkapi dokumen usaha sebelum toko dapat menerima pesanan.">{`Selamat bergabung, ${me?.shop.name ?? 'Mitra'}!`}</H1>
      <Card><T w="b" s={16} c={C.dark} style={{ marginBottom: 8 }}>Langkah berikutnya</T>{['Lengkapi identitas pemilik', 'Unggah dokumen usaha', 'Tunggu hasil verifikasi'].map((t, i) => <T key={t} c={C.muted} style={{ marginBottom: 3 }}>{i + 1}. {t}</T>)}</Card>
      <Card tone="soft"><T w="b" c={C.dark}>Siapkan dokumen yang jelas</T><T s={13} c={C.muted} style={{ marginTop: 4 }}>Gunakan dokumen asli, masih berlaku, dan seluruh bagiannya terlihat.</T></Card>
      <Btn label="Lengkapi dokumen usaha" onPress={() => navigation.replace('Docs')} />
      <Btn kind="outline" label="Lengkapi nanti" onPress={() => reset(navigation, 'Main')} />
    </Screen>
  );
}

/** Pemilihan berkas masih simulasi (sesuai prototipe): hanya mencatat nama file, tidak mengunggah isi file. */
const FilePick = ({ label, value, onPick, optional }: { label: string; value: string; onPick: () => void; optional?: boolean }) => (
  <Card style={{ marginBottom: 14 }}>
    <T w="b" c={C.dark}>{label}{optional ? '' : ' *'}</T>
    <T s={12} c={C.muted} style={{ marginVertical: 6 }}>{value ? `${value} · dipilih` : `Belum diunggah · ${optional ? 'PDF / JPG / PNG' : 'JPG / PNG'}, maks. 5 MB`}</T>
    <Btn kind="outline" label={value ? 'Ganti berkas' : `Unggah ${label.toLowerCase().replace('dokumen ', 'dokumen ')}`} onPress={onPick} style={{ height: 44, marginBottom: 0 }} />
  </Card>
);
const fakeFile = (prefix: string) => `${prefix}-${Date.now().toString().slice(-6)}.jpg`;

export function Docs({ navigation }: any) {
  const { me, act, refreshMe, showToast } = useStore();
  const [name, setName] = useState(me?.user.name ?? ''); const [nik, setNik] = useState(''); const [nib, setNib] = useState('');
  const [ktp, setKtp] = useState(''); const [nibFile, setNibFile] = useState(''); const [shop, setShop] = useState(''); const [busy, setBusy] = useState(false); const [kyc, setKyc] = useState(false);
  const send = async () => {
    if (!name.trim() || !/^\d{16}$/.test(nik) || !ktp || !shop) return showToast('Data belum lengkap', 'Isi nama, NIK 16 digit, foto KTP, dan foto toko.', 'warn');
    if (!kyc) return showToast('Persetujuan diperlukan', 'Setujui pemrosesan data identitas untuk verifikasi.', 'warn');
    setBusy(true);
    const r = await act(() => api('/merchant/verification', { method: 'POST', body: { ktpName: name.trim(), nik, ktpFile: ktp, nibNo: nib, nibFile, shopPhotoFile: shop, consentKyc: true } }));
    setBusy(false);
    if (r) { await refreshMe(); navigation.replace('Verify'); }
  };
  return (
    <Screen title="Dokumen usaha" onBack={() => navigation.goBack()}>
      <Tag>Verifikasi usaha · dokumen</Tag>
      <H1 sub="Data hanya digunakan untuk verifikasi mitra Savor. Kolom bertanda * wajib diisi.">Lengkapi dokumen usaha</H1>
      <Field label="Nama sesuai KTP *" value={name} onChangeText={setName} />
      <Field label="NIK *" placeholder="Masukkan 16 digit NIK" keyboardType="number-pad" maxLength={16} value={nik} onChangeText={t => setNik(t.replace(/\D/g, ''))} />
      <FilePick label="Foto KTP" value={ktp} onPick={() => setKtp(fakeFile('ktp'))} />
      <Field label="NIB (opsional)" placeholder="Masukkan nomor induk berusaha" keyboardType="number-pad" value={nib} onChangeText={setNib} />
      <FilePick label="Dokumen NIB (opsional)" optional value={nibFile} onPick={() => setNibFile(fakeFile('nib'))} />
      <FilePick label="Foto tampak depan toko" value={shop} onPick={() => setShop(fakeFile('toko'))} />
      <Card tone="orange"><T s={12} c="#8A5412">Versi demo: pemilihan berkas disimulasikan, hanya nama file yang tersimpan. Tidak ada foto atau dokumen yang benar-benar diunggah.</T></Card>
      <Pressable onPress={() => setKyc(!kyc)} style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}><Ionicons name={kyc ? 'checkbox' : 'square-outline'} size={22} color={C.primary} /><T s={13} style={{ flex: 1 }}>Saya menyatakan data ini benar dan menyetujui Savor memproses KTP, NIK, dan dokumen usaha saya semata-mata untuk verifikasi mitra. Data disimpan terenkripsi.</T></Pressable>
      <Btn label={busy ? 'Mengirim…' : 'Kirim untuk diverifikasi'} onPress={send} />
    </Screen>
  );
}

type Verif = { status: 'draft' | 'pending' | 'needs_fix' | 'verified' | 'rejected'; shopName: string; ktpName: string | null; nikMasked: string | null; hasKtp: boolean; hasNib: boolean; hasShopPhoto: boolean; submissionNo: string | null; submittedAt: string | null; notes: { title: string; detail: string }[] };
export function VerifyStatus({ navigation }: any) {
  const { me, act, refreshMe, showToast } = useStore();
  const { data: v, error, loading, reload } = useLoad<Verif>('/merchant/verification', 8000);
  const [name, setName] = useState(''); const [ktp, setKtp] = useState('');
  useEffect(() => { if (v?.ktpName && !name) setName(v.ktpName); }, [v]);
  const home = () => reset(navigation, 'Main');
  const dev = async (result: string) => { if (await act(() => api('/merchant/dev/verify', { method: 'POST', body: { result } }))) { await refreshMe(); reload(); } };
  const resend = async () => {
    if (!ktp) return showToast('Foto KTP belum diganti', 'Pilih foto KTP yang baru terlebih dahulu.', 'warn');
    if (await act(() => api('/merchant/verification', { method: 'POST', body: { ktpName: name.trim(), ktpFile: ktp, consentKyc: true } }))) { await refreshMe(); setKtp(''); reload(); }
  };
  if (error && !v) return <Screen title="Verifikasi usaha" onBack={home}><LoadError message={error.message} onRetry={reload} /></Screen>;
  if (loading && !v) return <Screen title="Verifikasi usaha" onBack={home}><Loading /></Screen>;
  if (!v) return null;
  const owner = firstName(me?.user.name ?? '');
  const check = (ok: boolean, t: string) => <T key={t} c={ok ? C.primary : C.muted} style={{ marginBottom: 3 }}>{ok ? '✓' : '•'} {t}</T>;
  return (
    <Screen title={v.status === 'needs_fix' ? 'Perbaiki data usaha' : 'Menunggu verifikasi'} onBack={home}>
      {v.status === 'pending' && <>
        <Tag tone="orange">Menunggu verifikasi</Tag>
        <H1 sub={`Terima kasih, ${owner}. Tim Savor sedang memeriksa data ${v.shopName}.`}>Dokumen sedang ditinjau</H1>
        <Card><T w="b" s={16} c={C.dark}>Pengajuan {v.submissionNo}</T><T s={13} c={C.muted} style={{ marginVertical: 4 }}>Dikirim {v.submittedAt ? dmyHm(v.submittedAt) : '-'}</T><T s={13} c={C.muted}>Estimasi peninjauan 1–2 hari kerja</T></Card>
        <Card><T w="b" s={16} c={C.dark} style={{ marginBottom: 8 }}>Status dokumen</T>{check(!!v.ktpName, 'Identitas pemilik diterima')}{check(v.hasKtp, 'Foto KTP diterima')}{check(v.hasShopPhoto, 'Foto toko diterima')}{check(false, 'Peninjauan oleh tim Savor')}</Card>
        <Card tone="soft"><T w="b" c={C.dark}>Kami akan memberi kabar</T><T s={13} c={C.muted} style={{ marginTop: 4 }}>Hasil verifikasi dikirim melalui email dan notifikasi. Toko belum dapat menerima pesanan selama ditinjau.</T></Card>
        <Btn label="Lihat data pengajuan" onPress={() => Alert.alert('Data pengajuan', `Nama sesuai KTP: ${v.ktpName}\nNIK: ${v.nikMasked}\nNIB: ${v.hasNib ? 'terlampir' : 'tidak diisi'}`)} />
        <Btn kind="outline" label="Kembali ke beranda" onPress={home} />
        {__DEV__ ? <Card tone="orange"><T w="b" s={12} c="#8A5412" style={{ marginBottom: 8 }}>SIMULASI TIM SAVOR (khusus development)</T>
          <Btn label="Setujui toko" onPress={() => dev('verified')} style={{ height: 44 }} /><Btn kind="outline" label="Minta perbaikan data" onPress={() => dev('needs_fix')} style={{ height: 44, marginBottom: 0 }} /></Card> : null}
      </>}
      {v.status === 'needs_fix' && <>
        <Tag tone="orange">Perlu perbaikan</Tag>
        <H1 sub={`Perbaiki bagian berikut agar verifikasi ${v.shopName} dapat dilanjutkan.`}>Ada data yang perlu diperbaiki</H1>
        {v.notes.map(n => <Card key={n.title} tone="soft"><T w="b" c={C.dark}>{n.title}</T><T s={13} c={C.muted} style={{ marginTop: 4 }}>{n.detail}</T></Card>)}
        <Card><T w="b" c={C.dark}>Foto KTP · Perlu diganti</T><T s={12} c={C.muted} style={{ marginVertical: 6 }}>{ktp ? `${ktp} · dipilih` : 'Belum diganti'}</T><Btn kind="outline" label="Ganti foto KTP" onPress={() => setKtp(fakeFile('ktp'))} style={{ height: 44, marginBottom: 0 }} /></Card>
        <Field label="Nama sesuai KTP *" value={name} onChangeText={setName} />
        <Card tone="soft"><T w="b" c={C.dark}>Data lain sudah sesuai</T><T s={13} c={C.muted} style={{ marginTop: 4 }}>Foto toko dan informasi usaha tidak perlu dikirim ulang.</T></Card>
        <Btn label="Kirim ulang perbaikan" onPress={resend} />
        <T s={12} c={C.muted}>Dengan mengirim ulang, kamu menyetujui pemrosesan data identitas untuk verifikasi. Pengajuan {v.submissionNo} · Ditinjau kembali setelah dikirim.</T>
      </>}
      {v.status === 'verified' && <>
        <Tag>✓ Terverifikasi</Tag><H1 sub={`${v.shopName} sudah resmi menjadi mitra Savor dan siap menerima pesanan.`}>Toko terverifikasi</H1>
        <Btn label="Ke beranda" onPress={home} />
      </>}
      {v.status === 'rejected' && <>
        <Tag tone="red">Pengajuan ditolak</Tag><H1 sub="Pengajuan verifikasi belum dapat disetujui. Hubungi bantuan merchant untuk informasi lebih lanjut.">Verifikasi tidak berhasil</H1>
        <Btn kind="outline" label="Kembali ke beranda" onPress={home} />
      </>}
      {v.status === 'draft' && <>
        <Tag tone="orange">Dokumen belum lengkap</Tag><H1 sub="Lengkapi dokumen usaha agar toko dapat diverifikasi.">Belum ada pengajuan</H1>
        <Btn label="Lengkapi dokumen usaha" onPress={() => navigation.replace('Docs')} />
      </>}
    </Screen>
  );
}

export function Forgot({ navigation }: any) {
  const { act, showToast } = useStore();
  const [email, setEmail] = useState(''); const [busy, setBusy] = useState(false);
  const send = async () => {
    if (!email.includes('@')) return showToast('Email tidak valid', 'Masukkan email merchant yang terdaftar.', 'warn');
    setBusy(true); const r = await act(() => api<{ devCode?: string }>('/auth/forgot', { method: 'POST', body: { email: email.trim() } })); setBusy(false);
    if (r) navigation.navigate('Otp', { email: email.trim(), devCode: r.devCode });
  };
  return (
    <Screen title="Lupa kata sandi" onBack={() => navigation.goBack()}>
      <Tag>Pemulihan akun · 1 dari 3</Tag>
      <H1 sub="Masukkan email yang terdaftar. Kami akan mengirim kode OTP untuk memulihkan akun merchant.">Lupa kata sandi?</H1>
      <Field label="Email merchant" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
      <Btn label={busy ? 'Mengirim…' : 'Kirim kode OTP'} onPress={send} />
      <Btn kind="outline" label="Kembali ke masuk" onPress={() => navigation.goBack()} />
      <Card tone="soft"><T w="b" c={C.dark}>Email tidak diterima?</T><T s={13} c={C.muted} style={{ marginTop: 4 }}>Periksa folder spam dan pastikan email sesuai dengan akun tokomu.</T></Card>
    </Screen>
  );
}

export function Otp({ navigation, route }: any) {
  const { act, showToast } = useStore();
  const { email, devCode } = route.params;
  const [code, setCode] = useState(''); const [busy, setBusy] = useState(false);
  const left = useCountdown(45); const ref = useRef<React.ComponentRef<typeof TextInput>>(null);
  const verify = async () => {
    if (code.length !== 6) return showToast('Kode belum lengkap', 'Masukkan 6 digit kode OTP.', 'warn');
    setBusy(true); const r = await act(() => api<{ resetToken: string }>('/auth/verify-otp', { method: 'POST', body: { email, code } })); setBusy(false);
    if (r) navigation.navigate('NewPass', { resetToken: r.resetToken });
  };
  const resend = async () => { const r = await act(() => api<{ devCode?: string }>('/auth/forgot', { method: 'POST', body: { email } })); if (r) navigation.replace('Otp', { email, devCode: r.devCode }); };
  return (
    <Screen title="Verifikasi OTP" onBack={() => navigation.goBack()}>
      <Tag>Pemulihan akun · 2 dari 3</Tag>
      <H1 sub={`Masukkan 6 digit kode yang dikirim ke ${email}. Kode berlaku 5 menit.`}>Periksa email kamu</H1>
      <Pressable onPress={() => ref.current?.focus()} style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 }}>
        {[0, 1, 2, 3, 4, 5].map(k => <View key={k} style={{ width: 48, height: 58, borderRadius: 14, borderWidth: 1.5, borderColor: C.primary, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' }}><T w="b" s={22} c={C.dark}>{code[k] ?? ''}</T></View>)}
        <TextInput ref={ref} value={code} onChangeText={t => setCode(t.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" autoFocus style={{ position: 'absolute', opacity: 0, width: '100%', height: '100%' }} />
      </Pressable>
      {left > 0 ? <T w="b" s={13} c={C.primary} style={{ marginBottom: 16 }}>Kirim ulang kode dalam {mmss(left)}</T> : <Pressable onPress={resend} style={{ marginBottom: 16 }}><T w="b" s={13} c={C.primary}>Kirim ulang kode</T></Pressable>}
      <Btn label={busy ? 'Memeriksa…' : 'Verifikasi kode'} onPress={verify} />
      <Btn kind="outline" label="Ubah alamat email" onPress={() => navigation.goBack()} />
      <Card tone="soft"><T w="b" c={C.dark}>Kode salah atau kedaluwarsa?</T><T s={13} c={C.muted} style={{ marginTop: 4 }}>Periksa kembali 6 digit kode. Setelah waktu habis, minta kode baru.</T></Card>
      {devCode ? <Card tone="orange"><T s={12} c="#8A5412">Mode development: belum ada pengiriman email, kode ditampilkan di sini → <T w="b" s={12} c="#8A5412">{devCode}</T></T></Card> : null}
    </Screen>
  );
}

export function NewPass({ navigation, route }: any) {
  const { act, showToast } = useStore();
  const [a, setA] = useState(''); const [b, setB] = useState(''); const [busy, setBusy] = useState(false);
  const rules: [string, boolean][] = [['Minimal 8 karakter', a.length >= 8], ['Mengandung huruf dan angka', /[A-Za-z]/.test(a) && /\d/.test(a)], ['Kedua kata sandi sama', a.length > 0 && a === b]];
  const save = async () => {
    if (!rules.every(r => r[1])) return showToast('Belum memenuhi syarat', 'Lengkapi semua ketentuan kata sandi.', 'warn');
    setBusy(true); const r = await act(() => api('/auth/reset', { method: 'POST', body: { resetToken: route.params.resetToken, password: a } })); setBusy(false);
    if (r) reset(navigation, 'Result', { title: 'Kata sandi diperbarui', tag: '✓ Pemulihan berhasil', heading: 'Kata sandi diperbarui', text: 'Akunmu sudah aman. Masuk kembali menggunakan kata sandi baru.', icon: 'shield-checkmark',
      notice: { title: 'Demi keamanan', text: 'Sesi di perangkat lain akan diakhiri.' }, primary: { label: 'Masuk dengan kata sandi baru', name: 'Login', reset: true } });
  };
  return (
    <Screen title="Kata sandi baru" onBack={() => navigation.goBack()}>
      <Tag>Pemulihan akun · 3 dari 3</Tag>
      <H1 sub="Gunakan kata sandi yang berbeda dari sebelumnya agar akun tetap aman.">Buat kata sandi baru</H1>
      <Field label="Kata sandi baru" secureTextEntry value={a} onChangeText={setA} />
      <Field label="Konfirmasi kata sandi baru" secureTextEntry value={b} onChangeText={setB} />
      <Card tone="soft"><T w="b" c={C.dark} style={{ marginBottom: 6 }}>Ketentuan kata sandi</T>{rules.map(([t, ok]) => <T key={t} s={13} c={ok ? C.primary : C.muted}>{ok ? '✓' : '○'} {t}</T>)}</Card>
      <Btn label={busy ? 'Menyimpan…' : 'Simpan kata sandi'} onPress={save} />
    </Screen>
  );
}

export function ServerScreen({ navigation }: any) {
  const { showToast } = useStore();
  const [url, setUrl] = useState(getBase());
  const test = async () => { try { await ping(url); showToast('Terhubung', 'Server Savor merespons dengan baik.'); } catch { showToast('Gagal terhubung', 'Server tidak merespons di alamat ini.', 'err'); } };
  const save = async () => { await setBase(url); showToast('Tersimpan', 'Alamat server diperbarui.'); navigation.goBack(); };
  return (
    <Screen title="Alamat server" onBack={() => navigation.goBack()}>
      <H1 sub="Isi alamat tempat backend Savor berjalan (port 3000 secara bawaan).">Alamat backend</H1>
      <Field label="URL server" value={url} onChangeText={setUrl} autoCapitalize="none" keyboardType="url" placeholder="http://192.168.1.10:3000" />
      <Btn kind="outline" label="Tes Koneksi" onPress={test} />
      <Btn label="Simpan" onPress={save} />
      <Card><T w="b" c={C.dark}>Pilih sesuai cara menyambung</T><T s={13} c={C.muted} style={{ marginTop: 6 }}>{'• Wi-Fi sama dengan laptop: http://<IP-laptop>:3000 (cek dengan ipconfig).\n• Kabel USB: jalankan "adb reverse tcp:3000 tcp:3000", lalu pakai http://localhost:3000.\n• Tunnel: pakai alamat https dari tunnel port 3000.'}</T></Card>
    </Screen>
  );
}

const CONSENT_LABEL: Record<string, string> = { merchant_terms: 'Syarat dan Ketentuan Mitra', privacy: 'Kebijakan Privasi' };
/** Ditampilkan saat versi Syarat/Kebijakan Privasi berubah atau akun lama belum punya catatan persetujuan. */
export function ConsentScreen({ navigation }: any) {
  const { me, acceptConsents, logout } = useStore();
  const required = me?.legal.required ?? [];
  const [on, setOn] = useState<Record<string, boolean>>({});
  const all = required.every(k => on[k]);
  const go = async () => { if (await acceptConsents(on)) reset(navigation, 'Main'); };
  return (
    <Screen>
      <H1 sub="Kami memperbarui ketentuan kemitraan dan cara data pribadi diproses. Baca dan setujui untuk melanjutkan.">Perbarui persetujuan</H1>
      {required.map(k => (
        <Pressable key={k} onPress={() => setOn(o => ({ ...o, [k]: !o[k] }))} style={{ flexDirection: 'row', gap: 10, marginBottom: 12, alignItems: 'center' }}>
          <Ionicons name={on[k] ? 'checkbox' : 'square-outline'} size={24} color={C.primary} /><T style={{ flex: 1 }}>{CONSENT_LABEL[k] ?? k}</T>
          <Pressable onPress={() => navigation.navigate(k === 'privacy' ? 'Privacy' : 'Terms')}><T w="b" s={13} c={C.primary}>Baca</T></Pressable>
        </Pressable>))}
      <Btn label="Setuju dan lanjutkan" onPress={go} disabled={!all} style={{ marginTop: 10 }} />
      <Btn kind="outline" label="Keluar" onPress={async () => { await logout(); reset(navigation, 'Login'); }} />
    </Screen>
  );
}
