# Template Website Top Up Game (Nexus Diji)

Template white-label top up game berbasis Next.js App Router, Supabase, dan Midtrans Snap.
Cakupan saat ini: MVP F-01 s.d. F-16 (kecuali panel admin yang menyusul di fase berikutnya).

## Stack

- Next.js 16 (App Router, webpack — Turbopack tidak dipakai)
- TypeScript, Tailwind CSS 4, CSS variable token
- Supabase (Postgres + RLS, service role hanya di server)
- Midtrans Snap (sandbox/production via env)
- Upstash Redis (rate limit, fallback in-memory saat development)
- Cloudflare Turnstile
- Adapter supplier (mock untuk development)
- WhatsApp gateway kompatibel Fonnte

## Menjalankan

```bash
npm install
cp .env.example .env.local   # isi minimal Supabase + Midtrans sandbox
npm run dev                  # next dev --webpack
```

Jalankan migrasi SQL di `supabase/migrations` berurutan, lalu `supabase/seed.sql`.
Tanpa env Supabase, katalog kosong dan halaman pesanan mengembalikan 404.

Perintah lain:

```bash
npm run typecheck
npm run lint
npm run build                # next build --webpack
```

## Environment penting

| Variabel | Kegunaan |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Database + RLS |
| `MIDTRANS_SERVER_KEY`, `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY`, `MIDTRANS_IS_PRODUCTION` | Snap |
| `SUPPLIER_ADAPTER`, `SUPPLIER_MOCK_OUTCOME`, `SUPPLIER_CALLBACK_SECRET` | Fulfillment |
| `WA_GATEWAY_URL`, `WA_GATEWAY_TOKEN`, `WA_ADMIN_NUMBER` | Notifikasi WhatsApp |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Rate limit |
| `TURNSTILE_SECRET_KEY`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Captcha checkout |
| `CRON_SECRET` | Proteksi `/api/cron/reconcile` |

## Endpoint

- `POST /api/orders` — buat pesanan tamu (rate limit + Turnstile + idempotency)
- `GET /api/orders/[code]` — polling status (rate limit, data terbatas)
- `POST /api/payments/snap` — buat/reuse token Snap
- `POST /api/webhooks/midtrans` — verifikasi signature SHA512 + konfirmasi status ke API Midtrans
- `POST /api/webhooks/supplier` — callback supplier (shared secret, konfirmasi ulang ke adapter)
- `GET|POST /api/cron/reconcile` — expire order, pulihkan PAID, cek PROCESSING, tandai pending lama, ulangi refund

### Konfigurasi Midtrans

Set URL notifikasi (Payment Notification URL) ke:

```
https://<domain>/api/webhooks/midtrans
```

### Vercel Cron

`vercel.json` menjalankan `/api/cron/reconcile` setiap 5 menit.
Isi `CRON_SECRET`; Vercel mengirim header `Authorization: Bearer <CRON_SECRET>`
bila variabel tersebut tersedia di project.

> Jadwal 5 menit memerlukan paket Vercel Pro. Di Hobby, cron dibatasi
> (umumnya sekali sehari); gunakan scheduler eksternal yang memanggil endpoint
> dengan header yang sama bila belum upgrade.

## Alur status

```
AWAITING_PAYMENT -> PAID -> PROCESSING -> SUCCESS
AWAITING_PAYMENT -> EXPIRED
PROCESSING -> FAILED -> REFUND_PENDING -> REFUNDED | REFUND_MANUAL
```

- Harga dan total selalu dihitung server; snapshot produk disimpan di order.
- `ref_id` supplier = `order_code` (unik), mencegah item ganda.
- Refund otomatis memakai `refund_key` tetap; jika metode tidak mendukung → `REFUND_MANUAL`.
- Supplier pending melewati `supplier_pending_minutes` hanya ditandai untuk admin,
  tidak di-refund otomatis.

## Catatan pengembangan

- Adapter supplier `mock` ditolak di production; tanpa adapter asli, order
  dibendera untuk tinjauan admin (tidak pernah sukses palsu).
- Dukungan refund otomatis Midtrans berbeda per metode pembayaran; uji di
  sandbox sebelum produksi. Respons yang tidak mendukung masuk `REFUND_MANUAL`.
- Notifikasi WhatsApp bersifat best-effort; status tetap dapat dicek di web.
- Font display memakai fallback Orbitron sampai file Betron tersedia.
- Dokumen legal (`/syarat`, `/privasi`) masih draf dan perlu review klien.
- Panel admin, laporan, dan sinkron supplier (F-09..F-13, F-16) menyusul.
