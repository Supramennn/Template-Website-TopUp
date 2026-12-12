# Desain – Template Website Top Up Game (Nexus Diji)

Mengacu ke **PRD.md v1.0**. ID fitur (F-xx) dan story (US-xx) sama dengan PRD.
**[perlu konfirmasi]** = belum diputuskan, jangan diasumsikan.

---

## 1. Prinsip dan Design System

**Prinsip:** mobile-first · neon tapi terbaca · satu halaman checkout 4 langkah · status selalu jelas · semua branding lewat token.

### Warna (CSS variable, bisa diganti per klien – F-13)

| Token | Nilai | Pakai untuk |
|---|---|---|
| `--bg` | `#050B1A` | Latar halaman |
| `--surface` | `#0B1530` | Kartu, panel |
| `--surface-2` | `#122046` | Input, hover |
| `--primary` | `#00A3FF` | Tombol utama, link, aksen (biru utama) |
| `--neon` | `#22D3FF` | Glow, border aktif |
| `--text` | `#E6F0FF` | Teks utama |
| `--muted` | `#8FA3C7` | Teks sekunder |
| `--success` | `#22C55E` | Sukses |
| `--warning` | `#F59E0B` | Pending/proses |
| `--danger` | `#EF4444` | Gagal/error |

Glow: `box-shadow: 0 0 12px color-mix(in srgb, var(--neon) 45%, transparent)`. Dipakai hemat (tombol utama, kartu terpilih). Nonaktifkan animasi saat `prefers-reduced-motion`.

### Tipografi
- Judul/display: **Betron** [perlu konfirmasi: file font + lisensi web]. Fallback: `'Orbitron', system-ui, sans-serif`.
- Teks isi dan angka harga: `Inter`, `system-ui` (Betron untuk judul saja agar mudah dibaca).
- Skala: 12 / 14 / 16 (isi) / 20 / 24 / 32 px; line-height 1.5.

### Spacing dan bentuk
- Skala 4 px (4, 8, 12, 16, 24, 32, 48). Radius: 8 (input), 12 (kartu), 999 (badge).
- Container maks 1200 px; gutter 16 px mobile, 24 px desktop.
- Breakpoint: 640 / 768 / 1024 px.

### Komponen UI

| Komponen | Catatan |
|---|---|
| Button (primary, ghost, danger) | Tinggi ≥ 44 px; state loading + disabled |
| Input, Select | Label di atas, pesan error di bawah, fokus glow |
| GameCard | Gambar 1:1, nama, publisher |
| ProductCard (nominal) | Nama, harga, state: normal / terpilih / disabled |
| PaymentMethodItem | Logo, nama, biaya (jika ada) |
| StepHeader | Penanda langkah 1–4 |
| StatusBadge | AWAITING_PAYMENT, PAID, PROCESSING, SUCCESS, FAILED, EXPIRED, REFUND_* |
| OrderSummary | Rincian harga, total, tombol bayar |
| Toast / Alert | Pesan sukses/error |
| Skeleton | Placeholder loading katalog |
| DataTable (admin) | Filter, paginasi, ekspor CSV |
| StatCard (admin) | Angka ringkasan dashboard |

---

## 2. Sitemap dan Alur Pengguna

```
/                       Beranda
/game/[slug]            Detail game + checkout (F-01..F-04)
/bayar/[orderCode]      Pembayaran Midtrans (F-05)
/pesanan/[orderCode]    Status pesanan (F-07)
/cek-pesanan            Cari pesanan
/faq  /syarat  /privasi  /kontak     (F-15)
/masuk  /daftar  /akun/riwayat       (fase 2, F-20)
/admin                  Dashboard
/admin/transaksi        (F-11)
/admin/game  /admin/produk           (F-09, F-10, F-16)
/admin/laporan          (F-12)
/admin/pengaturan       (F-13)
/admin/voucher          (fase 2, F-21)
```

**Alur pelanggan:** Beranda → pilih game → isi User ID/Zone ID → pilih nominal → isi WhatsApp → buat pesanan → bayar → halaman status (otomatis refresh) → notifikasi WA.

**Alur admin:** Login → dashboard → (kelola produk/harga | pantau transaksi | laporan | pengaturan).

---

## 3. Layout per Halaman (mobile-first)

**Beranda** (F-01, F-15)
1. Header: logo, pencarian, menu (hamburger di mobile)
2. Banner/hero (maks 3 slide, opsional)
3. Grid game: 3 kolom (mobile) / 6 kolom (desktop)
4. Blok keunggulan: cepat, aman, 24 jam
5. Footer: link statis, kontak, WA

**Detail game** (F-02, F-03, F-04)
1. Header game: gambar, nama, publisher, deskripsi singkat
2. Langkah 1 – Data akun (field dinamis)
3. Langkah 2 – Pilih nominal (grid kartu)
4. Langkah 3 – Kontak (WhatsApp wajib, email opsional)
5. Langkah 4 – Ringkasan + tombol "Beli Sekarang"
Di mobile, bar bawah menempel menampilkan total dan tombol.

**Pembayaran** (F-05): ringkasan, hitung mundur batas bayar, Snap Midtrans, tombol "Cek status".

**Status/Cek pesanan** (F-07, F-08)
- `/cek-pesanan`: input kode pesanan → ke `/pesanan/[orderCode]`
- Detail: StatusBadge, timeline status, rincian, instruksi (misal refund diproses), tombol hubungi admin via WA
- Auto-refresh (polling 5–10 detik) saat status PAID/PROCESSING

**Dashboard admin** (F-09..F-13): sidebar (drawer di mobile)
- Dashboard: StatCard (omzet hari ini, order sukses/gagal/pending, saldo supplier) + grafik 7 hari
- Transaksi: tabel filter status/tanggal/kode; detail + tombol "Cek ulang status supplier", "Kirim ulang", "Tandai refund manual"
- Game dan Produk: CRUD, field input, aktif/nonaktif, margin, tombol "Sinkron supplier"
- Laporan: periode, omzet, laba kotor, per game, ekspor CSV
- Pengaturan: nama toko, logo, warna, kontak, WA, metode pembayaran, batas bayar

---

## 4. Tech Stack

| Lapisan | Pilihan | Alasan |
|---|---|---|
| Frontend + backend | **Next.js (App Router) + TypeScript** | Satu codebase, SSG/ISR cepat untuk SEO, API route untuk webhook |
| Styling | Tailwind CSS (+ CSS variable token) | Ringan, mudah di-white-label |
| Database + Auth | **Supabase (Postgres + Auth)** | Cepat disiapkan, RLS, backup, region Singapura |
| Pembayaran | Midtrans Snap | Sesuai kebutuhan; webhook bersertifikat signature |
| Supplier | **Adapter** (interface tunggal) | Supplier belum dipilih; ganti tanpa ubah inti |
| Notifikasi | Gateway WhatsApp (mis. Fonnte) | Murah, sudah umum; resmi/Cloud API sebagai upgrade |
| Rate limit | Upstash Redis (ratelimit) | Serverless, ringan |
| Captcha | Cloudflare Turnstile | Gratis, ramah privasi |
| Monitoring | Sentry | Pantau error checkout/webhook |
| Hosting | **Vercel (region sin1) + Supabase (Singapura)** | Deploy cepat; pakai paket yang mengizinkan penggunaan komersial dan cron berkala [perlu konfirmasi biaya] |

Catatan: jangan aktifkan Turbopack. Gunakan build webpack bawaan; pada Next.js 16 jalankan `next dev --webpack`.

**Alternatif:**
- **Laravel + Livewire + MySQL** di VPS/shared hosting: cocok jika klien hanya punya hosting PHP biasa.
- **Hosting VPS sendiri (Docker + Postgres)**: biaya tetap, kontrol penuh, tapi maintenance lebih berat.

**Keputusan:** satu deployment dan satu database per klien. White-label lewat tabel `site_settings` + `site.config.ts` + env.

**Interface adapter supplier** (`lib/supplier/types.ts`): `checkBalance()`, `listProducts()`, `validateAccount()` (jika supplier mendukung [perlu konfirmasi]), `createOrder(refId, sku, target)`, `checkStatus(refId)`, `parseCallback(req)`.

---

## 5. Skema Database

Semua uang disimpan sebagai **integer rupiah**. Waktu `timestamptz` (UTC).

```mermaid
erDiagram
    games ||--o{ game_fields : has
    games ||--o{ products : has
    products ||--o{ orders : dibeli
    profiles ||--o{ orders : membuat
    orders ||--o{ payments : dibayar
    orders ||--o{ refunds : dikembalikan
    orders ||--o| voucher_redemptions : memakai
    vouchers ||--o{ voucher_redemptions : dipakai
    profiles ||--o{ audit_logs : aktor
```

| Tabel | Kolom utama | Fitur |
|---|---|---|
| `site_settings` | key (PK), value jsonb | F-13 |
| `games` | id, slug (unik), name, publisher, image_url, description, is_active, sort_order | F-01, F-09 |
| `game_fields` | id, game_id, key, label, type, required, regex, options jsonb, sort_order | F-02 |
| `products` | id, game_id, name, sku, supplier_sku, base_price, margin_type (`percent`/`flat`), margin_value, sell_price, is_active, supplier_active, sort_order | F-03, F-10, F-16 |
| `profiles` | id (= auth.users.id), name, phone, role (`customer`/`reseller`/`admin`), created_at | F-14, F-20 |
| `orders` | id, order_code (unik, acak ≤ 50 karakter), idempotency_key (unik), profile_id (null untuk tamu), product_id, product_snapshot jsonb, target_data jsonb, subtotal, discount, fee, total, contact_phone, contact_email, status, supplier_ref, supplier_status, supplier_sn, expires_at, created_at, updated_at | F-04..F-07 |
| `payments` | id, order_id, provider, gateway_order_id (unik), method, gross_amount, status, raw jsonb, paid_at | F-05 |
| `webhook_events` | id, source, event_key (unik), payload jsonb, signature_valid, processed_at | F-14 (idempotensi) |
| `refunds` | id, order_id, payment_id, amount, mode (`auto`/`manual`), status, reason, processed_by, note, created_at | F-11 |
| `audit_logs` | id, actor_id, action, entity, entity_id, meta jsonb, ip, created_at | F-14 |
| `banners` | id, image_url, link, sort_order, is_active | F-01 |
| `vouchers` | id, code (unik), type, value, min_total, max_discount, quota, used, starts_at, ends_at, is_active | F-21 (fase 2) |
| `voucher_redemptions` | id, voucher_id, order_id (unik), created_at | F-21 (fase 2) |
| `wallets` / `price_levels` | saldo member; harga per level | F-22, F-23 (fase 2) |

**Aturan penting:**
- `order_code` dibuat acak (bukan berurutan) → mencegah enumerasi pesanan.
- `product_snapshot` menyimpan nama/harga saat order, agar perubahan harga tidak mengubah riwayat.
- `sell_price >= base_price` ditegakkan di server dan constraint database.
- Index: `orders(status, created_at)`, `orders(order_code)`, `payments(gateway_order_id)`.
- RLS: tabel `orders`, `payments`, `refunds`, `webhook_events`, `audit_logs` tidak bisa diakses role `anon`; tulis/baca hanya lewat server (service role). Katalog (`games`, `products`, `game_fields`, `banners`) boleh dibaca publik untuk data yang aktif.
- `products.is_active` menyimpan keputusan admin; `products.supplier_active` menyimpan ketersediaan terakhir dari supplier. Keduanya wajib aktif sebelum order dapat dibuat. Sinkronisasi dapat menonaktifkan produk saat supplier melaporkan tidak tersedia atau status saldo/layanan tidak dapat diperiksa.

---

## 6. Diagram Alur Transaksi

### Alur utama (sukses, pending, gagal + refund)

```mermaid
sequenceDiagram
    actor U as Pelanggan
    participant W as Web Next.js
    participant DB as Database
    participant M as Midtrans
    participant S as Supplier

    U->>W: Checkout (game, nominal, User ID, kontak)
    W->>W: Validasi input, rate limit, captcha, hitung harga di server
    W->>DB: Buat order (idempotency key unik), status AWAITING_PAYMENT
    W->>M: Buat transaksi Snap (order_code, total)
    M-->>W: Snap token
    W-->>U: Tampilkan pembayaran
    U->>M: Bayar (QRIS, VA, e-wallet)
    M->>W: Webhook notifikasi
    W->>W: Verifikasi signature dan cocokkan nominal
    W->>M: Cek status transaksi lewat API
    W->>DB: Update atomik AWAITING_PAYMENT ke PAID (sekali saja)
    W->>S: Kirim order top up (ref_id = order_code)
    alt Supplier sukses
        S-->>W: Success
        W->>DB: Status SUCCESS
        W-->>U: WhatsApp sukses
    else Supplier pending
        S-->>W: Pending
        W->>DB: Status PROCESSING
        S->>W: Callback atau cron cek status
    else Supplier gagal
        S-->>W: Failed
        W->>DB: Status FAILED lalu REFUND_PENDING
        W->>M: Refund via API jika metode mendukung
        W-->>U: WhatsApp gagal dan info refund
    end
```

### Status order

```mermaid
stateDiagram-v2
    [*] --> AWAITING_PAYMENT
    AWAITING_PAYMENT --> PAID: settlement valid
    AWAITING_PAYMENT --> EXPIRED: expire, cancel, deny
    PAID --> PROCESSING: dikirim ke supplier
    PROCESSING --> SUCCESS: supplier sukses
    PROCESSING --> FAILED: supplier gagal
    FAILED --> REFUND_PENDING
    REFUND_PENDING --> REFUNDED: refund otomatis berhasil
    REFUND_PENDING --> REFUND_MANUAL: metode tidak mendukung
    REFUND_MANUAL --> REFUNDED: admin selesaikan
    SUCCESS --> [*]
    EXPIRED --> [*]
    REFUNDED --> [*]
```

### Aturan kasus khusus

| Kasus | Penanganan |
|---|---|
| **Pending bayar** | Status `AWAITING_PAYMENT` sampai `expires_at`; lewat batas → `EXPIRED` (via webhook expire atau cron) |
| **Webhook ganda/terlambat** | Disimpan di `webhook_events` (event_key unik); update status hanya jika transisi valid; selalu balas HTTP 200 setelah dicatat |
| **Supplier pending lama** | Cron (tiap ±5 menit) cek status order `PROCESSING`; lewat batas waktu [perlu konfirmasi, misal 30 menit] → tandai untuk tinjauan admin, jangan otomatis refund agar tidak terjadi refund ganda jika item ternyata masuk |
| **Supplier gagal** | `FAILED` → `REFUND_PENDING` otomatis |
| **Refund** | Otomatis via API Midtrans jika metode mendukung; selain itu `REFUND_MANUAL` (admin transfer dan tandai selesai; tercatat di `refunds` + `audit_logs`). Dukungan per metode [perlu konfirmasi ke Midtrans] |
| **Kirim ulang manual** | Admin hanya bisa kirim ulang jika status `FAILED`/`PROCESSING` dan memakai `ref_id` sama (cegah item ganda) |
| **Nominal tidak cocok** | Order ditandai anomali, tidak diproses, alert admin |
| **Order ganda** | Idempotency key unik; klik ganda "Beli" mengembalikan order yang sama |

---

## 7. Struktur Folder Proyek

```
topup-template/
├─ src/
│  ├─ app/
│  │  ├─ (public)/
│  │  │  ├─ page.tsx                    # Beranda
│  │  │  ├─ game/[slug]/page.tsx        # Detail + checkout
│  │  │  ├─ bayar/[orderCode]/page.tsx
│  │  │  ├─ pesanan/[orderCode]/page.tsx
│  │  │  ├─ cek-pesanan/page.tsx
│  │  │  └─ (statis)/faq|syarat|privasi|kontak
│  │  ├─ (akun)/                        # fase 2
│  │  ├─ admin/
│  │  │  ├─ page.tsx  transaksi/  game/  produk/  laporan/  pengaturan/
│  │  └─ api/
│  │     ├─ orders/route.ts             # buat order
│  │     ├─ orders/[code]/route.ts      # status
│  │     ├─ webhooks/midtrans/route.ts
│  │     ├─ webhooks/supplier/route.ts
│  │     └─ cron/reconcile/route.ts     # cek PROCESSING + expire
│  ├─ components/  (ui/, game/, checkout/, admin/)
│  ├─ lib/
│  │  ├─ supabase/   (client.ts, server.ts, admin.ts)
│  │  ├─ midtrans/   (snap.ts, signature.ts, refund.ts)
│  │  ├─ supplier/   (types.ts, index.ts, adapters/<nama>.ts)
│  │  ├─ orders/     (create.ts, transitions.ts)
│  │  ├─ pricing.ts
│  │  ├─ ratelimit.ts
│  │  ├─ notify/     (whatsapp.ts)
│  │  └─ validation/ (zod schema)
│  ├─ config/site.config.ts             # default white-label
│  ├─ styles/tokens.css                 # CSS variable warna/font
│  └─ middleware.ts                     # proteksi /admin + header keamanan
├─ supabase/migrations/                 # SQL skema + RLS
├─ public/brand/                        # logo, favicon, font
├─ .env.example
└─ README.md                            # panduan pasang klien baru
```

**Environment variable utama (`.env.example`):** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `MIDTRANS_SERVER_KEY`, `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY`, `MIDTRANS_IS_PRODUCTION`, `SUPPLIER_API_KEY`, `SUPPLIER_CALLBACK_SECRET`, `WA_GATEWAY_TOKEN`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `TURNSTILE_SECRET_KEY`, `CRON_SECRET`.

---

## 8. Checklist Keamanan dan Deployment

### Keamanan
- [ ] Signature webhook Midtrans diverifikasi (SHA512 dari `order_id + status_code + gross_amount + ServerKey`)
- [ ] Status dikonfirmasi ulang lewat API Midtrans sebelum fulfillment
- [ ] `gross_amount` webhook = `orders.total`; beda → tolak dan alert
- [ ] Callback supplier diverifikasi (secret/IP/signature sesuai supplier)
- [ ] Transisi status atomik (`UPDATE ... WHERE status = 'AWAITING_PAYMENT'`)
- [ ] Idempotency key + `webhook_events` unik; `ref_id` supplier = `order_code`
- [ ] Harga/total dihitung server; field klien hanya ID produk + input akun
- [ ] Validasi input (zod) + regex per field game; output di-escape
- [ ] Rate limit: buat order, cek pesanan, login admin; Turnstile di checkout
- [ ] `order_code` acak; halaman status tidak menampilkan data sensitif (kontak disamarkan)
- [ ] Admin: role `admin`, middleware proteksi `/admin` dan API admin, 2FA, sesi dibatasi
- [ ] RLS aktif di semua tabel; service role key hanya di server
- [ ] Secret hanya di env; tidak ada di repo/log; log tidak memuat data sensitif
- [ ] Header keamanan (CSP, HSTS, X-Frame-Options, Referrer-Policy)
- [ ] Audit log untuk aksi admin (ubah harga, refund, kirim ulang)
- [ ] Alert saldo supplier rendah; produk auto-nonaktif jika supplier error/saldo habis
- [ ] Kartu kredit tidak diaktifkan di MVP

### Deployment
- [ ] Environment terpisah: dev (sandbox Midtrans), staging, production
- [ ] Migrasi database lewat `supabase/migrations`; backup terjadwal aktif
- [ ] Domain + HTTPS; DNS (mis. Cloudflare)
- [ ] URL notifikasi Midtrans dan callback supplier diset ke domain produksi
- [ ] Vercel Cron dan `CRON_SECRET` aktif untuk `/api/cron/reconcile`
- [ ] Uji end-to-end di sandbox: sukses, pending, gagal+refund, expired, webhook ganda
- [ ] Uji coba transaksi kecil di produksi sebelum serah terima
- [ ] Sentry aktif; uptime monitor untuk beranda dan endpoint webhook
- [ ] Sitemap, robots, meta SEO diverifikasi; Lighthouse mobile ≥ 90
- [ ] Serah terima: akun admin klien, panduan admin, SOP refund manual

---

## 9. Pemetaan Fitur PRD ke Desain

| Fitur | Halaman/Komponen | Tabel | Endpoint/Modul |
|---|---|---|---|
| F-01 Katalog | Beranda, GameCard | games, banners | ISR `/` |
| F-02 Form akun | Detail game langkah 1 | game_fields | zod validation |
| F-03 Nominal | Detail game langkah 2 | products | `lib/pricing.ts` |
| F-04 Checkout tamu | Detail game langkah 3–4 | orders | `POST /api/orders` |
| F-05 Pembayaran | `/bayar/[orderCode]` | payments | `lib/midtrans`, webhook Midtrans |
| F-06 Fulfillment | — (otomatis) | orders, webhook_events | `lib/supplier`, webhook supplier, cron |
| F-07 Cek status | `/cek-pesanan`, `/pesanan/[orderCode]` | orders | `GET /api/orders/[code]` |
| F-08 Notifikasi WA | — | orders | `lib/notify/whatsapp.ts` |
| F-09 Kelola game/produk | `/admin/game`, `/admin/produk` | games, game_fields, products | server actions admin |
| F-10 Harga/margin | `/admin/produk` | products | `lib/pricing.ts` |
| F-11 Monitor transaksi | `/admin/transaksi` | orders, refunds, audit_logs | refund/retry actions |
| F-12 Laporan | `/admin/laporan` | orders, payments | query agregat + CSV |
| F-13 White-label | `/admin/pengaturan` | site_settings | `site.config.ts`, `tokens.css` |
| F-14 Keamanan | middleware, semua API | webhook_events, audit_logs | `ratelimit.ts`, Turnstile |
| F-15 Halaman statis | `/faq` dll. | — | halaman statis |
| F-16 Sinkron supplier | `/admin/produk` | products | `supplier.listProducts()`, cron |
| F-20 Member | `/masuk`, `/akun/riwayat` | profiles, orders | Supabase Auth |
| F-21 Voucher | Detail game, `/admin/voucher` | vouchers, voucher_redemptions | validasi server |
| F-22/23 Reseller, saldo | Akun, admin | price_levels, wallets | fase 2 |
| F-24 Email | — | orders | modul notify |
| F-25 Laporan lanjut | `/admin/laporan` | orders, products | agregat lanjutan |
