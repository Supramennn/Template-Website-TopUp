# AGENTS.md – Template Website Top Up Game (Nexus Diji)

Aturan tetap untuk coding agent. Baca file ini di awal setiap sesi.

## 1. Sumber Kebenaran
- `PRD.md` = apa yang dibangun. `desain.md` = tampilan, arsitektur, skema DB, alur transaksi, struktur folder, checklist keamanan.
- Jika dokumen bertentangan dengan permintaan di chat: hentikan, tunjukkan konfliknya, tanya. Jangan memilih sendiri.
- Item bertanda **[perlu konfirmasi]** belum diputuskan. Jangan diasumsikan diam-diam: pakai default paling aman, beri komentar `// TODO(konfirmasi): ...`, dan catat di `TODO.md`.
- Scope: hanya Fase 1 (F-01 s.d. F-16). Fase 2 (F-20 s.d. F-25) dan hal di luar dokumen jangan dikerjakan.

## 2. Stack (jangan diganti tanpa alasan tertulis)
Next.js App Router + TypeScript · Tailwind + CSS variable token · Supabase (Postgres, Auth, RLS) · Midtrans Snap · Upstash ratelimit · Cloudflare Turnstile · Sentry · deploy Vercel (sin1).
- **Jangan aktifkan Turbopack.** Pakai webpack; jika Next.js 16, dev script `next dev --webpack`.
- Jangan tambah dependency baru tanpa alasan tertulis di laporan.

## 3. Perintah
```
npm install
npm run dev          # development
npm run build        # harus lulus sebelum commit
npm run lint
npm run typecheck    # tsc --noEmit
npm test             # jika sudah ada
```
Sesuaikan jika script berbeda di `package.json` [sesuaikan].

## 4. Aturan Keamanan (WAJIB, tidak boleh dilanggar)
1. **Harga dan total selalu dihitung di server.** Klien hanya mengirim ID produk + input akun.
2. **Webhook Midtrans:** verifikasi signature (SHA512 dari `order_id + status_code + gross_amount + ServerKey`), cek ulang status lewat API Midtrans, cocokkan `gross_amount` dengan `orders.total`. Gagal salah satu → tolak, jangan proses.
3. **Idempotensi:** pakai `idempotency_key` pada order, `webhook_events.event_key` unik, dan `ref_id` supplier = `order_code`. Order/callback tidak boleh diproses dua kali.
4. **Transisi status atomik:** `UPDATE ... WHERE status = '<status_sebelumnya>'`, dan hanya transisi yang valid sesuai diagram status di `desain.md`.
5. **Jangan otomatis refund** order `PROCESSING` yang lama; tandai untuk tinjauan admin (cegah refund ganda).
6. **Secret hanya di env.** Jangan hardcode, jangan commit, jangan tulis ke log. `SUPABASE_SERVICE_ROLE_KEY` hanya di kode server.
7. **RLS aktif di semua tabel.** `orders`, `payments`, `refunds`, `webhook_events`, `audit_logs` tidak boleh dibaca/ditulis role `anon`.
8. **Validasi semua input** dengan zod (termasuk regex field game). Rate limit + Turnstile pada checkout; rate limit pada cek pesanan dan login admin.
9. **Admin:** semua halaman dan API `/admin` dilindungi role `admin`. Setiap aksi admin yang mengubah uang/harga/status tercatat di `audit_logs`.
10. `order_code` acak (bukan berurutan). Halaman status tidak menampilkan data sensitif penuh (samarkan kontak).
11. Kartu kredit tidak diaktifkan di MVP. Jangan simpan data kartu.

## 5. Konvensi Kode
- Uang = **integer rupiah**. Waktu = `timestamptz` (UTC).
- Struktur folder mengikuti `desain.md` bagian 7. Supplier lewat adapter (`lib/supplier/`); sediakan **mock adapter** untuk pengujian.
- White-label hanya lewat `site_settings`, `site.config.ts`, `tokens.css`, dan env. Jangan hardcode nama toko, logo, atau warna di komponen.
- Komponen UI: mobile-first, tap target ≥ 44 px, kontras teks ≥ 4,5:1, efek neon dimatikan pada `prefers-reduced-motion`.
- Font: Betron untuk judul (fallback Orbitron), Inter untuk teks isi. Pastikan lisensi Betron sebelum produksi [perlu konfirmasi].
- Bahasa UI dan komentar: Indonesia. Nama variabel/kode: Inggris.
- Perubahan seminimal yang diperlukan. Jangan refactor di luar tugas.
- Kegagalan notifikasi WhatsApp tidak boleh menggagalkan order.

## 6. Alur Kerja
1. Kerjakan per fase sesuai instruksi. Mulai dengan membaca dokumen dan membuat rencana; jangan langsung menulis kode besar.
2. Sebelum commit: `build`, `lint`, `typecheck` (dan test jika ada) harus lulus.
3. Satu commit per fase, pesan commit jelas (mis. `feat(checkout): buat order dengan idempotency key`).
4. Setelah tiap fase, laporkan singkat: apa yang dibuat, file penting, cara menjalankan, hasil uji, hal yang perlu konfirmasi. Tunggu "lanjut" sebelum fase berikutnya.
5. Jangan mengklaim fitur selesai atau uji lulus tanpa benar-benar menjalankannya.

## 7. Pengujian Minimum (sandbox Midtrans + mock supplier)
Sukses · supplier pending · supplier gagal + refund · order expired · webhook ganda · klik "Beli" ganda · nominal webhook tidak cocok · akses admin tanpa login.

## 8. Dilarang
- Mengubah skema DB tanpa migrasi di `supabase/migrations/`.
- Memakai service role key di sisi klien.
- Menonaktifkan RLS, verifikasi signature, atau rate limit "sementara".
- Menghapus atau melewati audit log.
- Commit file `.env`, kunci API, atau data pelanggan.
- Mengerjakan Fase 2 atau menambah fitur di luar `PRD.md`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
