# Savor Merchant (Expo + React Native + TypeScript)

Aplikasi untuk mitra penjual Savor. Memakai backend yang sama dengan aplikasi pembeli (`savor-backend`, PostgreSQL).

## Menjalankan
1. Jalankan backend lebih dulu (lihat README `savor-backend`).
2. Di folder ini: `npm install`, lalu `npx expo start` (atau `--tunnel`).
3. Buka lewat Expo Go. Di halaman Masuk, ketuk **Atur alamat server (developer)** dan isi alamat backend
   (`http://IP-LAPTOP:3000`, atau `http://localhost:3000` dengan `adb reverse tcp:3000 tcp:3000`).

## Mencoba alur lengkap (dua aplikasi sekaligus)
1. **Merchant:** Daftar sebagai merchant → Lengkapi dokumen usaha → di layar "Dokumen sedang ditinjau" tekan **Setujui toko** (simulasi tim Savor, hanya di mode development).
2. **Merchant:** tab Menu → tambah menu (harga Savor harus lebih murah dari harga normal, stok > 0).
3. **Pembeli** (aplikasi `savor-client`): menu itu muncul di katalog. Pesan dan bayar.
4. **Merchant:** tab Pesanan → Terima → Tandai siap → Verifikasi kode (6 digit dari detail pesanan pembeli).
5. **Merchant:** tab Saldo → pendapatan bersih masuk. Tambah rekening → Tarik saldo (minimal Rp 50.000) → simulasikan hasil bank.

## Catatan
- Pemilihan berkas dokumen (KTP, NIB, foto toko) masih simulasi: hanya nama file yang tersimpan.
- Foto menu belum tersedia; kartu menu memakai warna latar.
- Tombol "Simulasi tim Savor" dan "Simulasi bank" hanya tampil di mode development dan menggantikan aplikasi admin.
- Data di layar Pesanan dan Beranda diperbarui otomatis tiap beberapa detik; tarik layar ke bawah untuk memuat ulang.

## Keamanan dan privasi (UU PDP)
- Token login disimpan di Keychain/Keystore (`expo-secure-store`). Setelah memperbarui, semua pengguna perlu masuk ulang sekali.
- Pendaftaran wajib menyetujui Syarat Mitra dan Kebijakan Privasi; pengiriman dokumen verifikasi butuh persetujuan khusus.
- Ubah rekening dan tarik saldo meminta kata sandi akun. Nomor rekening lengkap tidak pernah ditampilkan.
- Nomor pelanggan hanya bisa dilihat selama pesanan aktif (tombol "Hubungi pelanggan").
- Toko → **Privasi dan data saya**: unduh data, keluar dari semua perangkat, hapus akun (diblokir jika masih ada saldo atau pesanan aktif).
