import React, { useState } from 'react';
import { View, Pressable, Alert, Share } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C } from '../theme';
import { T, Btn, Card, Screen, H1, Tag, Field, ListRow } from '../ui';
import { useStore } from '../store';
import { ping, getBase } from '../api';

const FAQ: [string, string][] = [
  ['Bagaimana cara memproses pesanan?', 'Buka tab Pesanan. Pesanan yang sudah dibayar muncul di tab Baru. Tekan Terima, siapkan makanan, lalu tandai Siap diambil.'],
  ['Bagaimana memverifikasi kode pengambilan?', 'Saat pelanggan datang, minta ia menunjukkan kode 6 digit pada detail pesanannya. Masukkan kode itu di layar Verifikasi kode. Kode benar = pesanan selesai dan saldo bertambah.'],
  ['Kapan saldo masuk dan bagaimana menariknya?', 'Pendapatan bersih (setelah biaya layanan 5%) masuk saat kode pengambilan diverifikasi. Tarik saldo dari tab Saldo, minimal Rp 50.000 dengan biaya pencairan Rp 2.500.'],
  ['Kenapa menumu tidak tampil di pembeli?', 'Menu tampil jika toko sudah terverifikasi, tidak sedang ditutup sementara, dan menu berstatus aktif.'],
  ['Pelanggan tidak datang, apa yang harus dilakukan?', 'Setelah batas waktu pengambilan lewat, buka pesanan lalu pilih Tidak datang? dan kirim laporan. Pesanan tidak dihitung sebagai pendapatan.'],
];
export function Help({ navigation }: any) {
  const { showToast } = useStore();
  const [open, setOpen] = useState(-1);
  const check = async () => { try { await ping(getBase()); showToast('Koneksi normal', 'Server Savor merespons dengan baik.', 'info'); } catch { navigation.navigate('Offline'); } };
  return (
    <Screen title="Bantuan merchant" onBack={() => navigation.goBack()}>
      <H1 sub="Jawaban singkat untuk pertanyaan yang sering muncul.">Ada yang bisa dibantu?</H1>
      {FAQ.map(([q, a], i) => (
        <Pressable key={q} onPress={() => setOpen(open === i ? -1 : i)}>
          <Card><View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}><T w="b" c={C.dark} style={{ flex: 1 }}>{q}</T><Ionicons name={open === i ? 'chevron-up' : 'chevron-down'} size={18} color={C.muted} /></View>{open === i ? <T s={13} c={C.muted} style={{ marginTop: 8 }}>{a}</T> : null}</Card>
        </Pressable>))}
      <Btn label="Hubungi tim Savor" onPress={() => Alert.alert('Segera hadir', 'Kontak tim Savor belum tersambung di versi demo.')} />
      <Btn kind="outline" label="Periksa koneksi" onPress={check} />
    </Screen>
  );
}

const TERMS: [string, string][] = [
  ['1. Tentang kemitraan', 'Savor mempertemukan merchant yang memiliki makanan berlebih layak konsumsi dengan pembeli di sekitarnya.'],
  ['2. Kelayakan makanan', 'Merchant menjamin makanan yang dijual masih layak dikonsumsi, dijelaskan dengan jujur, dan disimpan dengan baik. Merchant wajib mencantumkan informasi alergen bila ada.'],
  ['3. Harga dan stok', 'Merchant mengatur harga Savor dan stok. Stok harus diperbarui agar pembeli tidak memesan menu yang sudah habis.'],
  ['4. Pesanan dan pengambilan', 'Pesanan diterima atau ditolak dengan alasan yang jelas. Pesanan diserahkan hanya setelah kode pengambilan diverifikasi.'],
  ['5. Biaya layanan dan pencairan', 'Savor mengenakan biaya layanan 5% dari penjualan. Saldo dapat ditarik ke rekening atas nama pemilik atau usaha dengan biaya pencairan yang berlaku.'],
  ['6. Pembatalan dan laporan', 'Pembatalan oleh merchant harus disertai penjelasan. Pelanggan yang tidak datang dapat dilaporkan setelah batas waktu pengambilan lewat.'],
  ['7. Data dan verifikasi', 'Data identitas dan dokumen usaha hanya digunakan untuk verifikasi mitra, disimpan terenkripsi, dan dijaga kerahasiaannya.'],
  ['8. Data pelanggan', 'Nama dan nomor telepon pelanggan hanya boleh dipakai untuk menyiapkan dan menyerahkan pesanan. Dilarang menyimpan di luar aplikasi, membagikan, atau memakainya untuk promosi. Akses ke kontak pelanggan dicatat.'],
  ['9. Perubahan ketentuan', 'Perubahan ketentuan diinformasikan melalui aplikasi sebelum diberlakukan.'],
];
export function Terms({ navigation }: any) {
  return (
    <Screen title="Syarat Mitra Savor" onBack={() => navigation.goBack()}>
      <Tag tone="orange">Draf isi · Belum berlaku</Tag>
      <H1 sub="Contoh naskah untuk ditinjau dan disetujui pengelola Savor sebelum dipublikasikan.">Syarat dan ketentuan mitra</H1>
      {TERMS.map(([h, b]) => <View key={h} style={{ marginBottom: 14 }}><T w="b" s={16} c={C.dark}>{h}</T><T c={C.muted}>{b}</T></View>)}
      <Btn kind="outline" label="Bantuan merchant" onPress={() => navigation.navigate('Help')} />
    </Screen>
  );
}

export function Offline({ navigation }: any) {
  const { showToast } = useStore();
  const retry = async () => { try { await ping(getBase()); navigation.goBack(); } catch { showToast('Masih offline', 'Periksa koneksimu atau alamat server.', 'err'); } };
  return (
    <Screen scroll={false}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: 120, height: 120, borderRadius: 60, backgroundColor: C.orangeSoft, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="cloud-offline-outline" size={52} color="#C26A12" /></View>
        <T w="b" s={22} c={C.dark} style={{ marginTop: 20 }}>Tidak ada koneksi</T>
        <T c={C.muted} style={{ textAlign: 'center', marginVertical: 8 }}>Pesanan baru tidak akan masuk sampai koneksi pulih. Periksa Wi-Fi, data seluler, atau alamat server.</T>
        <Btn label="Coba lagi" onPress={retry} style={{ alignSelf: 'stretch', marginTop: 10 }} />
        <Btn kind="outline" label="Atur alamat server" onPress={() => navigation.navigate('Server')} style={{ alignSelf: 'stretch' }} />
      </View>
    </Screen>
  );
}

const PRIVACY: [string, string][] = [
  ['1. Pengendali data', 'Savor dikelola oleh [NAMA BADAN HUKUM PENGELOLA], alamat [ALAMAT]. Kontak pelindungan data pribadi: [EMAIL/PEJABAT PDP].'],
  ['2. Data merchant yang kami proses', 'Data akun (nama, email, WhatsApp), informasi toko, data verifikasi (nama KTP, NIK, berkas dokumen), rekening bank untuk pencairan, riwayat pesanan, saldo, dan pencairan.'],
  ['3. Tujuan dan dasar pemrosesan', 'Verifikasi mitra, menjalankan layanan pemesanan, membayarkan saldo, mencegah penipuan, dan memenuhi kewajiban hukum. Dasarnya adalah persetujuanmu dan pelaksanaan perjanjian kemitraan.'],
  ['4. Perlindungan data sensitif', 'NIK dan nomor rekening disimpan terenkripsi dan hanya ditampilkan tersamar. Perubahan rekening dan pencairan memerlukan konfirmasi kata sandi. Akses ke data pribadi dicatat.'],
  ['5. Berbagi data', 'Pembeli melihat nama dan informasi tokomu. Penyedia pembayaran dan bank menerima data yang diperlukan untuk pencairan. Kami tidak menjual datamu.'],
  ['6. Penyimpanan dan penghapusan', 'Data disimpan selama kemitraan berlangsung dan selama diperlukan untuk kewajiban hukum dan pembukuan. Saat akun dihapus, identitas, dokumen, dan rekeningmu dihapus atau disamarkan; catatan keuangan tetap disimpan tanpa identitas.'],
  ['7. Hakmu', 'Kamu dapat mengunduh data, memperbaiki informasi toko, menarik persetujuan, dan menghapus akun melalui Toko → Privasi dan data saya. Akun tidak bisa dihapus selama masih ada saldo, pesanan aktif, atau pencairan diproses.'],
  ['8. Pelanggaran data', 'Jika terjadi kegagalan pelindungan data, kami memberi tahu kamu dan pihak berwenang sesuai ketentuan hukum.'],
  ['9. Perubahan kebijakan', 'Jika kebijakan berubah, kamu akan diminta membaca dan menyetujui versi terbaru di dalam aplikasi.'],
];
export function Privacy({ navigation }: any) {
  return (
    <Screen title="Kebijakan privasi" onBack={() => navigation.goBack()}>
      <Tag tone="orange">Draf isi · Belum berlaku</Tag>
      <H1 sub="Draf untuk ditinjau penasihat hukum dan disetujui pengelola Savor sebelum dipublikasikan. Bagian dalam [ ] harus diisi.">Kebijakan privasi mitra</H1>
      {PRIVACY.map(([h, b]) => <View key={h} style={{ marginBottom: 14 }}><T w="b" s={16} c={C.dark}>{h}</T><T c={C.muted}>{b}</T></View>)}
    </Screen>
  );
}

/** Hak pengguna atas data pribadi: unduh, keluar dari semua perangkat, hapus akun. */
export function PrivacyData({ navigation }: any) {
  const { exportData, deleteAccount, logoutAll, showToast } = useStore();
  const [pw, setPw] = useState(''); const [busy, setBusy] = useState(false);
  const doExport = async () => {
    if (!pw) return showToast('Kata sandi diperlukan', 'Masukkan kata sandi untuk mengonfirmasi.', 'warn');
    setBusy(true); const d = await exportData(pw); setBusy(false);
    if (d) Share.share({ title: 'Data Savor Merchant saya', message: JSON.stringify(d, null, 2) }).catch(() => {});
  };
  const doDelete = () => {
    if (!pw) return showToast('Kata sandi diperlukan', 'Masukkan kata sandi untuk mengonfirmasi.', 'warn');
    Alert.alert('Hapus akun merchant secara permanen?', 'Toko ditutup, menu dihapus, dan data identitas, dokumen, serta rekeningmu dihapus. Catatan keuangan disimpan tanpa identitas. Tindakan ini tidak bisa dibatalkan.', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Hapus akun', style: 'destructive', onPress: async () => { if (await deleteAccount(pw)) { showToast('Akun dihapus', 'Terima kasih sudah menjadi mitra Savor.', 'info'); navigation.reset({ index: 0, routes: [{ name: 'Login' }] }); } } },
    ]);
  };
  const outAll = () => Alert.alert('Keluar dari semua perangkat?', 'Kamu perlu masuk lagi di setiap perangkat, termasuk yang ini.', [{ text: 'Batal', style: 'cancel' }, { text: 'Keluar semua', style: 'destructive', onPress: async () => { await logoutAll(); navigation.reset({ index: 0, routes: [{ name: 'Login' }] }); } }]);
  return (
    <Screen title="Privasi dan data saya" onBack={() => navigation.goBack()}>
      <H1 sub="Kamu berhak mengakses, mengunduh, dan menghapus data pribadimu. Konfirmasi dengan kata sandi.">Kendalikan datamu</H1>
      <Field label="Kata sandi akun" secureTextEntry value={pw} onChangeText={setPw} />
      <Btn kind="outline" label={busy ? 'Menyiapkan…' : 'Unduh data saya'} onPress={doExport} disabled={busy} />
      <Btn kind="outline" label="Keluar dari semua perangkat" onPress={outAll} />
      <Btn kind="danger" label="Hapus akun" onPress={doDelete} />
      <Card tone="orange"><T s={12} c="#8A5412">Akun tidak bisa dihapus selama masih ada saldo, pesanan yang perlu diproses, atau pencairan yang sedang diproses.</T></Card>
      <Card style={{ paddingVertical: 4 }}><ListRow icon="shield-checkmark-outline" label="Kebijakan privasi" onPress={() => navigation.navigate('Privacy')} /><ListRow icon="document-text-outline" label="Syarat Mitra Savor" onPress={() => navigation.navigate('Terms')} /></Card>
    </Screen>
  );
}
