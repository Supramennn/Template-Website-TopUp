# PRD – Template Website Top Up Game (Nexus Diji)

Versi 1.0 · Status: Draft siap eksekusi
Tanda **[perlu konfirmasi]** = belum diputuskan, jangan diasumsikan saat development.

---

## 1. Ringkasan Produk dan Tujuan

**Produk:** Template website top up game dan voucher digital, dijual/di-white-label oleh Nexus Diji ke klien (pemilik toko top up).

**Produk yang dijual:** diamond, UC, voucher game, produk digital lain [perlu konfirmasi: daftar kategori awal].

**Tujuan:**
1. Klien baru bisa live ≤ 1 hari kerja (ganti logo, warna, nama, daftar game, kunci API).
2. Transaksi otomatis end-to-end: bayar → top up masuk tanpa campur tangan admin.
3. Aman untuk transaksi uang: callback tervalidasi, tanpa order ganda, harga dihitung server.
4. Cepat dan nyaman di HP (mobile-first).

**Keputusan arsitektur bisnis (asumsi):** satu deployment per klien (single-tenant), bukan SaaS multi-tenant [perlu konfirmasi].

---

## 2. Target Pengguna dan Persona

| Persona | Deskripsi | Kebutuhan utama |
|---|---|---|
| **Rafi, 19, gamer** | Akses via HP, top up Mobile Legends/Free Fire tiap minggu | Cepat, murah, bayar QRIS/e-wallet, status jelas |
| **Dimas, 24, reseller** (fase 2) | Jual ulang ke teman/komunitas | Harga khusus, riwayat, saldo |
| **Bu Sari, pemilik toko** | Admin, non-teknis | Atur harga/margin, pantau transaksi, laporan, tanpa coding |
| **Tim Nexus Diji** | Implementator template | Kustomisasi via konfigurasi, bukan ubah kode |

---

## 3. User Story dan Acceptance Criteria

| ID | User story | Acceptance criteria |
|---|---|---|
| US-01 | Sebagai gamer, saya ingin mencari dan memilih game | Beranda menampilkan game aktif; pencarian by nama menampilkan hasil ≤ 1 detik; game nonaktif tidak tampil |
| US-02 | Sebagai gamer, saya ingin mengisi User ID/Zone ID | Field mengikuti konfigurasi game; validasi format (regex); pesan error jelas; tidak bisa lanjut jika wajib kosong |
| US-03 | Sebagai gamer, saya ingin memilih nominal | Daftar nominal dengan harga final; produk stok kosong/nonaktif tampil disabled |
| US-04 | Sebagai gamer, saya ingin checkout tanpa daftar | Cukup isi nomor WhatsApp (email opsional); ringkasan pesanan tampil sebelum bayar |
| US-05 | Sebagai gamer, saya ingin bayar dengan QRIS/VA/e-wallet | Metode tersedia sesuai Midtrans; instruksi bayar tampil; order kedaluwarsa otomatis sesuai batas waktu |
| US-06 | Sebagai gamer, saya ingin item masuk otomatis setelah bayar | Setelah pembayaran valid, order dikirim ke supplier otomatis; status berubah SUCCESS ≤ 60 detik pada kondisi normal [target awal] |
| US-07 | Sebagai gamer, saya ingin cek status pesanan | Input kode pesanan menampilkan status; kode acak (tidak berurutan); dibatasi rate limit |
| US-08 | Sebagai gamer, saya ingin diberi tahu hasilnya | WhatsApp terkirim saat: menunggu bayar, sukses, gagal/refund |
| US-09 | Sebagai gamer, saya ingin uang kembali jika top up gagal | Order gagal setelah bayar otomatis masuk antrean refund; status refund terlihat di halaman pesanan |
| US-10 | Sebagai admin, saya ingin mengelola game dan produk | CRUD game, field input, produk; aktif/nonaktif; urutan tampil |
| US-11 | Sebagai admin, saya ingin mengatur harga dan margin | Margin persen atau nominal per produk/game; sistem menolak harga jual < harga modal |
| US-12 | Sebagai admin, saya ingin memantau transaksi | Daftar order dengan filter status/tanggal; detail lengkap; aksi manual (cek ulang status, refund manual) tercatat di audit log |
| US-13 | Sebagai admin, saya ingin melihat laporan penjualan | Omzet, jumlah order, laba kotor, per hari/bulan/game; ekspor CSV |
| US-14 | Sebagai Nexus Diji, saya ingin mengganti branding klien | Logo, nama, warna utama, kontak, daftar game diatur lewat pengaturan/konfigurasi tanpa ubah komponen |
| US-15 | Sebagai admin, saya ingin akses admin yang aman | Login wajib; hanya role admin; sesi kedaluwarsa; percobaan login dibatasi |
| US-16 | Sebagai gamer (fase 2), saya ingin punya akun dan riwayat | Daftar/login; riwayat transaksi; checkout tamu tetap tersedia |
| US-17 | Sebagai gamer (fase 2), saya ingin memakai voucher/promo | Kode divalidasi server (masa berlaku, kuota, minimal belanja); diskon tidak membuat harga di bawah modal |

---

## 4. Daftar Fitur

### MVP (Fase 1)

| ID | Fitur | Story |
|---|---|---|
| F-01 | Katalog game + pencarian | US-01 |
| F-02 | Form data akun dinamis per game (User ID/Zone ID) | US-02 |
| F-03 | Pilihan nominal/produk | US-03 |
| F-04 | Checkout tamu (kontak WhatsApp, email opsional) | US-04 |
| F-05 | Pembayaran Midtrans (QRIS, VA, e-wallet) | US-05 |
| F-06 | Fulfillment otomatis via adapter supplier | US-06, US-09 |
| F-07 | Cek status pesanan | US-07 |
| F-08 | Notifikasi WhatsApp | US-08 |
| F-09 | Admin: kelola game dan produk | US-10 |
| F-10 | Admin: harga dan margin | US-11 |
| F-11 | Admin: monitor transaksi + retry/refund manual | US-12, US-09 |
| F-12 | Admin: laporan penjualan dasar + ekspor CSV | US-13 |
| F-13 | Konfigurasi white-label | US-14 |
| F-14 | Keamanan dan anti-abuse (lintas fitur) | US-15 |
| F-15 | Halaman statis: FAQ, syarat, privasi, kontak | — |
| F-16 | Sinkron produk dan harga supplier (tombol manual + terjadwal) | US-11 |

### Fase 2

| ID | Fitur | Story |
|---|---|---|
| F-20 | Login member + riwayat transaksi | US-16 |
| F-21 | Voucher/promo | US-17 |
| F-22 | Reseller + harga bertingkat | — |
| F-23 | Saldo/deposit member | — |
| F-24 | Notifikasi email | — |
| F-25 | Laporan lanjut (laba per produk, grafik) | US-13 |

---

## 5. Kebutuhan Non-Fungsional

**Performa** (target awal, diukur di HP 4G):
- LCP ≤ 2,5 detik; Lighthouse mobile ≥ 90
- JS awal ≤ 150 KB gzip; gambar WebP/AVIF, lazy-load

**Keamanan** (wajib):
- Verifikasi signature callback Midtrans + cek ulang status ke API Midtrans + cocokkan nominal
- Idempotensi: order dan callback tidak boleh diproses dua kali
- Harga dan total dihitung di server; input klien tidak dipercaya
- Rate limiting (checkout, cek pesanan, login admin) + captcha di checkout
- Admin: role-based access, rekomendasi 2FA, audit log
- Secret hanya di environment variable; tidak ada di repo/klien
- Tidak menyimpan data kartu; data pribadi minimal (nomor WA, User ID) sesuai UU PDP

**SEO:** halaman game dirender statis/ISR; title, meta description, Open Graph, sitemap.xml, robots.txt, URL slug bersih.

**Ketersediaan dan operasional:** target uptime 99,5% [perlu konfirmasi SLA ke klien]; error tracking (Sentry); log transaksi; peringatan saldo supplier rendah.

**Aksesibilitas dan UX:** kontras teks ≥ 4,5:1 meski tema neon; tap target ≥ 44 px; efek neon menghormati `prefers-reduced-motion`.

---

## 6. Metrik Sukses

| Metrik | Target awal |
|---|---|
| Waktu pasang klien baru | ≤ 1 hari kerja |
| Success rate top up (setelah bayar) | ≥ 97% |
| Konversi checkout (dibuat → dibayar) | ≥ 60% |
| Waktu rata-rata bayar → sukses | ≤ 60 detik |
| Order ganda / double fulfillment | 0 |
| Refund gagal-otomatis ditangani | ≤ 24 jam |
| LCP mobile | ≤ 2,5 detik |

Angka adalah target awal, dievaluasi setelah klien pertama live.

---

## 7. Risiko dan Asumsi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Persetujuan Midtrans untuk kategori top up/voucher digital belum tentu otomatis | Tidak bisa live | Ajukan akun produksi sejak Fase 0 [perlu konfirmasi kebijakan] |
| Supplier belum dipilih; API tiap supplier beda | Jadwal molor | Pola adapter; pilih supplier di Fase 0 |
| Saldo supplier habis atau supplier down | Order gagal | Cek saldo terjadwal, auto-nonaktifkan produk, alert admin |
| Harga modal supplier berubah | Margin negatif | Sinkron harga terjadwal + guard harga jual ≥ modal |
| Refund tidak didukung semua metode (mis. VA) | Refund manual | Alur refund manual + SOP admin [perlu konfirmasi ke Midtrans] |
| Fraud/chargeback | Rugi | Kartu kredit tidak diaktifkan di MVP |
| Gateway WhatsApp tidak resmi (mis. Fonnte) bisa dibatasi | Notifikasi gagal | Status tetap bisa dicek di web; opsi WA resmi di fase lanjut |
| Lisensi font Betron | Masalah legal | Pastikan lisensi web/komersial [perlu konfirmasi] |
| Kewajiban hukum klien (pendaftaran PSE, syarat dan ketentuan) | Operasional | Sertakan halaman syarat/privasi; klien bertanggung jawab atas izin [perlu konfirmasi] |

**Asumsi:** satu developer + AI coding tool; hosting Vercel + Supabase; supplier punya API dengan callback atau cek status [perlu konfirmasi].

---

## 8. Roadmap dan Estimasi Waktu

| Fase | Isi | Estimasi |
|---|---|---|
| **0. Persiapan** | Pilih supplier, akun Midtrans sandbox → produksi, lisensi font, aset brand, keputusan [perlu konfirmasi] | 1 minggu |
| **1. MVP** | F-01 s.d. F-16 | 5–6 minggu |
| **2. Pengembangan** | F-20 s.d. F-25 | 4 minggu |
| **3. Hardening dan paket jual** | Uji beban, dokumentasi pemasangan, panduan klien | 1–2 minggu |

Estimasi mengasumsikan 1 developer; ubah jika tim berbeda.

---

## 9. Out of Scope

- Aplikasi native Android/iOS
- Multi-tenant SaaS (satu panel untuk banyak klien)
- Pembayaran kartu kredit dan transfer manual (MVP)
- Multi-bahasa dan multi-mata uang
- Marketplace jual-beli akun/item antar pengguna
- Live chat, program afiliasi, sistem poin/gamifikasi
- Pembuatan konten/artwork game (disediakan klien)
