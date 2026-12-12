# TODO Konfirmasi Klien

Daftar item yang belum final. Jangan menganggap item di sini sudah disetujui.
Tandai selesai hanya setelah klien memberi keputusan tertulis.

## Operasional dan bisnis

- [ ] **Domain produksi** — isi `NEXT_PUBLIC_SITE_URL` HTTPS. Nilai ini dipakai untuk metadata, sitemap, robots, dan HSTS.
- [ ] **Nomor WhatsApp resmi** — ganti default di `src/config/site.config.ts` dan `site_settings`.
- [ ] **Batas waktu pembayaran** — default 60 menit; sesuaikan dengan kebijakan klien.
- [ ] **Batas supplier pending** — default 30 menit sebelum order ditandai untuk tinjauan admin (bukan refund otomatis).
- [ ] **Daftar kategori produk awal** — diamond, UC, voucher, dan produk digital lain.
- [ ] **SLA dan uptime** — target PRD 99,5%; sesuaikan dengan paket Vercel/Supabase klien.
- [ ] **Legal** — dokumen `/syarat` dan `/privasi` masih draf; perlu review penasihat hukum, termasuk kewajiban PSE dan perlindungan data.
- [ ] **Lisensi font Betron** — pastikan lisensi web/komersial sebelum produksi. Sementara memakai fallback Orbitron.
- [ ] **Aset brand** — logo, warna, dan nama toko final.

## Supplier

- [ ] **Pemilihan vendor supplier** dan adapter resmi di `src/lib/supplier/`.
- [ ] **Signature callback supplier** — MVP memakai shared secret `SUPPLIER_CALLBACK_SECRET`; ganti dengan signature/IP allowlist resmi vendor.
- [ ] **Dukungan `validateAccount`** — apakah supplier menyediakan validasi akun sebelum order.
- [ ] **SKU dan harga supplier** — jalankan sinkronisasi setelah adapter asli terpasang.
- [ ] **Peringatan saldo rendah** — tentukan ambang dan kanal notifikasi.

## Pembayaran

- [ ] **Akun Midtrans produksi** — pengajuan dan persetujuan kategori top up/voucher digital.
- [ ] **Dukungan refund per metode** — konfirmasi ke Midtrans; metode yang tidak mendukung otomatis masuk `REFUND_MANUAL`.
- [ ] **SOP refund manual** — alur transfer, bukti, dan pencatatan admin.
- [ ] **Batas nominal dan metode aktif** — sesuaikan `enabled_payments` dan `payment_expiry_minutes`.

## Keamanan dan infrastruktur

- [ ] **MFA/2FA admin** — aktifkan di Supabase Auth; aplikasi tidak menyimpan secret TOTP.
- [ ] **Kebijakan masa sesi admin** — atur di Supabase Auth sesuai risiko klien.
- [ ] **Project Sentry** — isi `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN`, dan bila perlu `SENTRY_ORG`, `SENTRY_PROJECT`, `SENTRY_AUTH_TOKEN`.
- [ ] **Uptime monitor** — pantau beranda dan endpoint webhook di luar Vercel.
- [ ] **Backup database** — aktifkan backup terjadwal Supabase dan uji restore.
- [ ] **Environment terpisah** — dev (sandbox), staging, production; jangan pakai kredensial produksi di lokal.
- [ ] **CSP ketat tanpa `'unsafe-inline'`** — opsional fase berikutnya; memerlukan nonce dan membuat halaman terkait dinamis.

## Pengujian yang belum dijalankan

- [ ] Uji end-to-end sandbox Midtrans: sukses, supplier pending, supplier gagal + refund, order expired, webhook ganda, klik "Beli" ganda, nominal webhook tidak cocok, dan akses admin tanpa login. Belum dijalankan karena repo tidak memiliki kredensial sandbox/Supabase.
- [ ] Uji Lighthouse mobile ≥ 90 setelah konten dan aset brand final.
- [ ] Uji transaksi kecil di produksi sebelum serah terima.
