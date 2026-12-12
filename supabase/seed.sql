-- Seed demo Fase 1. Aman dijalankan berulang:
-- data yang sudah ada tidak ditimpa (on conflict do nothing).

insert into public.site_settings (key, value) values
  ('store_name', '"Nexus Top Up"'),
  ('tagline', '"Top up game cepat, aman, dan otomatis 24 jam."'),
  ('description', '"Top up diamond, UC, dan voucher game favoritmu. Pembayaran QRIS, VA, dan e-wallet dengan proses otomatis."'),
  ('logo_url', '"/brand/logo.svg"'),
  ('primary_color', '"#00A3FF"'),
  ('neon_color', '"#22D3FF"'),
  ('contact_whatsapp', '"6281234567890"'),
  ('contact_email', '"halo@nexustopup.id"'),
  ('contact_address', '"Jakarta, Indonesia"'),
  ('payment_expiry_minutes', '30'),
  ('supplier_pending_minutes', '30'),
  ('enabled_payments', '["other_qris", "bca_va", "bni_va", "bri_va", "permata_va", "gopay", "shopeepay"]')
on conflict (key) do nothing;

insert into public.games
  (id, slug, name, publisher, image_url, description, is_active, sort_order)
values
  (
    '10000000-0000-4000-8000-000000000001',
    'mobile-legends',
    'Mobile Legends: Bang Bang',
    'Moonton',
    '/games/mobile-legends.svg',
    'Top up Diamond Mobile Legends instan. Masukkan User ID dan Zone ID dengan benar.',
    true,
    1
  ),
  (
    '10000000-0000-4000-8000-000000000002',
    'free-fire',
    'Free Fire',
    'Garena',
    '/games/free-fire.svg',
    'Isi Diamond Free Fire otomatis 24 jam. Cukup masukkan Player ID.',
    true,
    2
  ),
  (
    '10000000-0000-4000-8000-000000000003',
    'pubg-mobile',
    'PUBG Mobile',
    'Level Infinite',
    '/games/pubg-mobile.svg',
    'Beli UC PUBG Mobile dengan proses cepat dan aman.',
    true,
    3
  ),
  (
    '10000000-0000-4000-8000-000000000004',
    'genshin-impact',
    'Genshin Impact',
    'HoYoverse',
    '/games/genshin-impact.svg',
    'Top up Genesis Crystal untuk petualangan di Teyvat.',
    true,
    4
  )
on conflict (slug) do nothing;

insert into public.game_fields
  (id, game_id, key, label, type, required, regex, options, sort_order)
values
  (
    '20000000-0000-4000-8000-000000000101',
    '10000000-0000-4000-8000-000000000001',
    'user_id',
    'User ID',
    'text',
    true,
    '^[0-9]{6,15}$',
    null,
    1
  ),
  (
    '20000000-0000-4000-8000-000000000102',
    '10000000-0000-4000-8000-000000000001',
    'zone_id',
    'Zone ID',
    'text',
    true,
    '^[0-9]{3,6}$',
    null,
    2
  ),
  (
    '20000000-0000-4000-8000-000000000201',
    '10000000-0000-4000-8000-000000000002',
    'player_id',
    'Player ID',
    'text',
    true,
    '^[0-9]{6,15}$',
    null,
    1
  ),
  (
    '20000000-0000-4000-8000-000000000301',
    '10000000-0000-4000-8000-000000000003',
    'player_id',
    'Player ID',
    'text',
    true,
    '^[0-9]{6,15}$',
    null,
    1
  ),
  (
    '20000000-0000-4000-8000-000000000401',
    '10000000-0000-4000-8000-000000000004',
    'uid',
    'UID',
    'text',
    true,
    '^[0-9]{9}$',
    null,
    1
  ),
  (
    '20000000-0000-4000-8000-000000000402',
    '10000000-0000-4000-8000-000000000004',
    'server',
    'Server',
    'select',
    true,
    null,
    '[{"label":"Asia","value":"asia"},{"label":"America","value":"america"},{"label":"Europe","value":"europe"},{"label":"TW/HK/MO","value":"tw_hk_mo"}]',
    2
  )
on conflict (game_id, key) do nothing;

insert into public.products
  (id, game_id, name, sku, supplier_sku, base_price, margin_type, margin_value, sell_price, is_active, sort_order)
values
  ('30000000-0000-4000-8000-000000000101', '10000000-0000-4000-8000-000000000001', '86 Diamond', 'MLBB-86', 'MOCK-MLBB-86', 20000, 'percent', 10, 22000, true, 1),
  ('30000000-0000-4000-8000-000000000102', '10000000-0000-4000-8000-000000000001', '172 Diamond', 'MLBB-172', 'MOCK-MLBB-172', 40000, 'percent', 10, 44000, true, 2),
  ('30000000-0000-4000-8000-000000000103', '10000000-0000-4000-8000-000000000001', '257 Diamond', 'MLBB-257', 'MOCK-MLBB-257', 60000, 'percent', 10, 66000, true, 3),
  ('30000000-0000-4000-8000-000000000104', '10000000-0000-4000-8000-000000000001', '343 Diamond', 'MLBB-343', 'MOCK-MLBB-343', 80000, 'percent', 10, 88000, true, 4),
  ('30000000-0000-4000-8000-000000000105', '10000000-0000-4000-8000-000000000001', '514 Diamond', 'MLBB-514', 'MOCK-MLBB-514', 120000, 'percent', 10, 132000, true, 5),
  ('30000000-0000-4000-8000-000000000106', '10000000-0000-4000-8000-000000000001', '706 Diamond', 'MLBB-706', 'MOCK-MLBB-706', 160000, 'percent', 10, 176000, true, 6),
  ('30000000-0000-4000-8000-000000000107', '10000000-0000-4000-8000-000000000001', 'Weekly Diamond Pass', 'MLBB-WDP', 'MOCK-MLBB-WDP', 28000, 'percent', 10, 30800, true, 7),
  ('30000000-0000-4000-8000-000000000108', '10000000-0000-4000-8000-000000000001', 'Twilight Pass', 'MLBB-TWILIGHT', 'MOCK-MLBB-TWILIGHT', 150000, 'percent', 10, 165000, true, 8),
  ('30000000-0000-4000-8000-000000000201', '10000000-0000-4000-8000-000000000002', '70 Diamond', 'FF-70', 'MOCK-FF-70', 10000, 'percent', 10, 11000, true, 1),
  ('30000000-0000-4000-8000-000000000202', '10000000-0000-4000-8000-000000000002', '140 Diamond', 'FF-140', 'MOCK-FF-140', 20000, 'percent', 10, 22000, true, 2),
  ('30000000-0000-4000-8000-000000000203', '10000000-0000-4000-8000-000000000002', '355 Diamond', 'FF-355', 'MOCK-FF-355', 50000, 'percent', 10, 55000, true, 3),
  ('30000000-0000-4000-8000-000000000204', '10000000-0000-4000-8000-000000000002', '720 Diamond', 'FF-720', 'MOCK-FF-720', 100000, 'percent', 10, 110000, true, 4),
  ('30000000-0000-4000-8000-000000000301', '10000000-0000-4000-8000-000000000003', '60 UC', 'PUBG-60', 'MOCK-PUBG-60', 15000, 'percent', 10, 16500, true, 1),
  ('30000000-0000-4000-8000-000000000302', '10000000-0000-4000-8000-000000000003', '325 UC', 'PUBG-325', 'MOCK-PUBG-325', 75000, 'percent', 10, 82500, true, 2),
  ('30000000-0000-4000-8000-000000000303', '10000000-0000-4000-8000-000000000003', '660 UC', 'PUBG-660', 'MOCK-PUBG-660', 150000, 'percent', 10, 165000, true, 3),
  ('30000000-0000-4000-8000-000000000401', '10000000-0000-4000-8000-000000000004', '60 Genesis Crystal', 'GI-60', 'MOCK-GI-60', 16000, 'percent', 10, 17600, true, 1),
  ('30000000-0000-4000-8000-000000000402', '10000000-0000-4000-8000-000000000004', '300 + 30 Genesis Crystal', 'GI-330', 'MOCK-GI-330', 79000, 'percent', 10, 86900, true, 2),
  ('30000000-0000-4000-8000-000000000403', '10000000-0000-4000-8000-000000000004', '980 + 110 Genesis Crystal', 'GI-1090', 'MOCK-GI-1090', 249000, 'percent', 10, 273900, true, 3)
on conflict (sku) do nothing;
