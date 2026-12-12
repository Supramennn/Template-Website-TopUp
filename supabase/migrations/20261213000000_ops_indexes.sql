-- Index operasional untuk cron rekonsiliasi dan refund.
-- Aman dijalankan setelah migrasi awal.

create index if not exists orders_processing_updated_idx
  on public.orders (updated_at)
  where status = 'PROCESSING';

create index if not exists refunds_status_created_idx
  on public.refunds (status, created_at);

-- Satu refund aktif per order mencegah refund ganda saat webhook/cron balapan.
create unique index if not exists refunds_active_order_unique_idx
  on public.refunds (order_id)
  where status in ('pending', 'processed', 'manual_required');
