-- Skema awal Template Website Top Up Game (Fase 1).
-- Semua nominal uang disimpan sebagai integer rupiah.
-- Waktu memakai timestamptz (UTC).

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function public.set_updated_at() from public, anon, authenticated;

-- ============================================================
-- Pengaturan white-label
-- ============================================================

create table public.site_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now(),
  constraint site_settings_key_format check (key ~ '^[a-z0-9_]{2,64}$')
);

create trigger site_settings_set_updated_at
before update on public.site_settings
for each row execute function public.set_updated_at();

-- ============================================================
-- Katalog
-- ============================================================

create table public.games (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  publisher text,
  image_url text,
  description text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint games_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  constraint games_name_not_blank check (length(btrim(name)) > 0)
);

create index games_active_sort_idx
  on public.games (is_active, sort_order, name);

create trigger games_set_updated_at
before update on public.games
for each row execute function public.set_updated_at();

create table public.game_fields (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games(id) on delete cascade,
  key text not null,
  label text not null,
  type text not null default 'text',
  required boolean not null default true,
  regex text,
  options jsonb,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint game_fields_key_format check (key ~ '^[a-zA-Z][a-zA-Z0-9_]{0,49}$'),
  constraint game_fields_type_check check (type in ('text', 'number', 'select')),
  constraint game_fields_options_check check (
    options is null or jsonb_typeof(options) = 'array'
  ),
  constraint game_fields_game_key_unique unique (game_id, key)
);

create index game_fields_game_sort_idx
  on public.game_fields (game_id, sort_order);

create trigger game_fields_set_updated_at
before update on public.game_fields
for each row execute function public.set_updated_at();

create table public.products (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games(id) on delete cascade,
  name text not null,
  sku text not null unique,
  supplier_sku text,
  base_price integer not null,
  margin_type text not null default 'percent',
  margin_value integer not null default 0,
  sell_price integer not null,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  synced_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint products_base_price_check check (base_price >= 0),
  constraint products_sell_price_check check (sell_price >= 0),
  constraint products_margin_type_check check (margin_type in ('percent', 'flat')),
  constraint products_margin_value_check check (margin_value >= 0),
  constraint products_sell_price_gte_base check (sell_price >= base_price),
  constraint products_name_not_blank check (length(btrim(name)) > 0)
);

create index products_game_active_sort_idx
  on public.products (game_id, is_active, sort_order);

create unique index products_supplier_sku_unique_idx
  on public.products (supplier_sku)
  where supplier_sku is not null;

create trigger products_set_updated_at
before update on public.products
for each row execute function public.set_updated_at();

create table public.banners (
  id uuid primary key default gen_random_uuid(),
  image_url text not null,
  link text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index banners_active_sort_idx
  on public.banners (is_active, sort_order);

create trigger banners_set_updated_at
before update on public.banners
for each row execute function public.set_updated_at();

-- ============================================================
-- Pengguna
-- ============================================================

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text,
  phone text,
  role text not null default 'customer',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_role_check check (role in ('customer', 'reseller', 'admin'))
);

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', '')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ============================================================
-- Transaksi
-- ============================================================

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  idempotency_key text not null unique,
  profile_id uuid references public.profiles(id) on delete set null,
  product_id uuid not null references public.products(id) on delete restrict,
  product_snapshot jsonb not null,
  target_data jsonb not null,
  subtotal integer not null,
  discount integer not null default 0,
  fee integer not null default 0,
  total integer not null,
  contact_phone text not null,
  contact_email text,
  status text not null default 'AWAITING_PAYMENT',
  supplier_ref text,
  supplier_status text,
  supplier_sn text,
  expires_at timestamptz not null,
  needs_review boolean not null default false,
  review_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint orders_code_length check (length(order_code) between 6 and 50),
  constraint orders_idempotency_length check (length(idempotency_key) between 16 and 100),
  constraint orders_status_check check (
    status in (
      'AWAITING_PAYMENT',
      'PAID',
      'PROCESSING',
      'SUCCESS',
      'FAILED',
      'EXPIRED',
      'REFUND_PENDING',
      'REFUNDED',
      'REFUND_MANUAL'
    )
  ),
  constraint orders_product_snapshot_object check (jsonb_typeof(product_snapshot) = 'object'),
  constraint orders_target_data_object check (jsonb_typeof(target_data) = 'object'),
  constraint orders_subtotal_check check (subtotal >= 0),
  constraint orders_discount_check check (discount >= 0 and discount <= subtotal),
  constraint orders_fee_check check (fee >= 0),
  constraint orders_total_check check (total >= 0),
  constraint orders_total_calc check (total = subtotal - discount + fee),
  constraint orders_contact_phone_check check (length(btrim(contact_phone)) >= 8),
  constraint orders_expiry_after_created check (expires_at > created_at),
  constraint orders_supplier_ref_matches_code check (
    supplier_ref is null or supplier_ref = order_code
  )
);

create index orders_status_created_idx
  on public.orders (status, created_at desc);

create index orders_awaiting_expiry_idx
  on public.orders (expires_at)
  where status = 'AWAITING_PAYMENT';

create index orders_product_idx
  on public.orders (product_id);

create unique index orders_supplier_ref_unique_idx
  on public.orders (supplier_ref)
  where supplier_ref is not null;

create trigger orders_set_updated_at
before update on public.orders
for each row execute function public.set_updated_at();

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  provider text not null default 'midtrans',
  gateway_order_id text not null unique,
  method text,
  gross_amount integer not null,
  status text not null default 'pending',
  raw jsonb,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint payments_gross_amount_check check (gross_amount >= 0)
);

create index payments_order_idx
  on public.payments (order_id, created_at desc);

create trigger payments_set_updated_at
before update on public.payments
for each row execute function public.set_updated_at();

create table public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  source text not null,
  event_key text not null unique,
  payload jsonb not null,
  signature_valid boolean not null default false,
  processed_at timestamptz,
  created_at timestamptz not null default now()
);

create index webhook_events_source_created_idx
  on public.webhook_events (source, created_at desc);

create table public.refunds (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  payment_id uuid references public.payments(id) on delete set null,
  amount integer not null,
  mode text not null,
  status text not null default 'pending',
  reason text,
  processed_by uuid references public.profiles(id) on delete set null,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint refunds_amount_check check (amount > 0),
  constraint refunds_mode_check check (mode in ('auto', 'manual')),
  constraint refunds_status_check check (
    status in ('pending', 'processed', 'failed', 'manual_required')
  )
);

create index refunds_order_idx
  on public.refunds (order_id, created_at desc);

create trigger refunds_set_updated_at
before update on public.refunds
for each row execute function public.set_updated_at();

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity text not null,
  entity_id text,
  meta jsonb,
  ip text,
  created_at timestamptz not null default now()
);

create index audit_logs_created_idx
  on public.audit_logs (created_at desc);

create index audit_logs_entity_idx
  on public.audit_logs (entity, entity_id);

-- ============================================================
-- Skema Fase 2 (tabel disiapkan, fitur belum aktif)
-- ============================================================

create table public.vouchers (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  type text not null,
  value integer not null,
  min_total integer not null default 0,
  max_discount integer,
  quota integer,
  used integer not null default 0,
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint vouchers_type_check check (type in ('percent', 'flat')),
  constraint vouchers_value_check check (value > 0),
  constraint vouchers_min_total_check check (min_total >= 0),
  constraint vouchers_max_discount_check check (max_discount is null or max_discount > 0),
  constraint vouchers_quota_check check (quota is null or quota >= 0),
  constraint vouchers_used_check check (used >= 0),
  constraint vouchers_used_lte_quota check (quota is null or used <= quota),
  constraint vouchers_period_check check (
    starts_at is null or ends_at is null or starts_at < ends_at
  )
);

create trigger vouchers_set_updated_at
before update on public.vouchers
for each row execute function public.set_updated_at();

create table public.voucher_redemptions (
  id uuid primary key default gen_random_uuid(),
  voucher_id uuid not null references public.vouchers(id) on delete cascade,
  order_id uuid not null unique references public.orders(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.wallets (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles(id) on delete cascade,
  balance integer not null default 0,
  updated_at timestamptz not null default now(),
  constraint wallets_balance_check check (balance >= 0)
);

create trigger wallets_set_updated_at
before update on public.wallets
for each row execute function public.set_updated_at();

create table public.price_levels (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  level text not null,
  price integer not null,
  updated_at timestamptz not null default now(),
  constraint price_levels_price_check check (price >= 0),
  constraint price_levels_unique unique (product_id, level)
);

create trigger price_levels_set_updated_at
before update on public.price_levels
for each row execute function public.set_updated_at();

-- ============================================================
-- RLS
-- ============================================================

alter table public.site_settings enable row level security;
alter table public.games enable row level security;
alter table public.game_fields enable row level security;
alter table public.products enable row level security;
alter table public.profiles enable row level security;
alter table public.orders enable row level security;
alter table public.payments enable row level security;
alter table public.webhook_events enable row level security;
alter table public.refunds enable row level security;
alter table public.audit_logs enable row level security;
alter table public.banners enable row level security;
alter table public.vouchers enable row level security;
alter table public.voucher_redemptions enable row level security;
alter table public.wallets enable row level security;
alter table public.price_levels enable row level security;

-- Katalog publik hanya data aktif.
create policy "games_public_read_active"
on public.games for select
to anon, authenticated
using (is_active = true);

create policy "game_fields_public_read_active_game"
on public.game_fields for select
to anon, authenticated
using (
  exists (
    select 1 from public.games
    where games.id = game_fields.game_id
      and games.is_active = true
  )
);

create policy "products_public_read_active"
on public.products for select
to anon, authenticated
using (
  is_active = true
  and exists (
    select 1 from public.games
    where games.id = products.game_id
      and games.is_active = true
  )
);

create policy "banners_public_read_active"
on public.banners for select
to anon, authenticated
using (is_active = true);

create policy "profiles_read_own"
on public.profiles for select
to authenticated
using (id = auth.uid());

-- Tidak ada policy untuk orders, payments, refunds, webhook_events,
-- audit_logs, site_settings, vouchers, wallets, dan price_levels.
-- Semua akses lewat service role di server setelah otorisasi aplikasi.

-- ============================================================
-- Hak akses (defense in depth; RLS tetap aktif)
-- ============================================================

revoke all on table public.site_settings from anon, authenticated;
revoke all on table public.games from anon, authenticated;
revoke all on table public.game_fields from anon, authenticated;
revoke all on table public.products from anon, authenticated;
revoke all on table public.profiles from anon, authenticated;
revoke all on table public.orders from anon, authenticated;
revoke all on table public.payments from anon, authenticated;
revoke all on table public.webhook_events from anon, authenticated;
revoke all on table public.refunds from anon, authenticated;
revoke all on table public.audit_logs from anon, authenticated;
revoke all on table public.banners from anon, authenticated;
revoke all on table public.vouchers from anon, authenticated;
revoke all on table public.voucher_redemptions from anon, authenticated;
revoke all on table public.wallets from anon, authenticated;
revoke all on table public.price_levels from anon, authenticated;

grant select on table public.games to anon, authenticated;
grant select on table public.game_fields to anon, authenticated;
grant select on table public.products to anon, authenticated;
grant select on table public.banners to anon, authenticated;
grant select on table public.profiles to authenticated;
