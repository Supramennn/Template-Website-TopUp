-- Laporan admin dan tindakan refund manual yang atomik.

alter table public.products
  add column supplier_active boolean not null default true;

create or replace function public.admin_delete_empty_game(
  p_game_id uuid,
  p_actor_id uuid,
  p_ip text
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_game_slug text;
begin
  select g.slug
    into v_game_slug
  from public.games as g
  where g.id = p_game_id
  for update;

  if not found or exists (
    select 1 from public.products as p where p.game_id = p_game_id
  ) then
    return false;
  end if;

  delete from public.games where id = p_game_id;

  insert into public.audit_logs (actor_id, action, entity, entity_id, meta, ip)
  values (
    p_actor_id,
    'game.deleted',
    'games',
    p_game_id::text,
    jsonb_build_object('slug', v_game_slug),
    nullif(left(p_ip, 64), '')
  );

  return true;
end;
$$;

create or replace function public.admin_order_summary(p_from date, p_to date)
returns table (status text, order_count bigint)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select o.status, count(*)::bigint
  from public.orders as o
  where (o.created_at at time zone 'Asia/Jakarta')::date between p_from and p_to
  group by o.status;
$$;

create or replace function public.admin_sales_report(p_from date, p_to date)
returns table (
  report_date date,
  game_name text,
  order_count bigint,
  successful_orders bigint,
  revenue bigint,
  gross_profit bigint
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    (o.created_at at time zone 'Asia/Jakarta')::date as report_date,
    coalesce(o.product_snapshot ->> 'gameName', 'Tidak diketahui') as game_name,
    count(*)::bigint as order_count,
    count(*) filter (where o.status = 'SUCCESS')::bigint as successful_orders,
    coalesce(sum(o.total) filter (where o.status = 'SUCCESS'), 0)::bigint as revenue,
    coalesce(
      sum(
        greatest(
          coalesce((o.product_snapshot ->> 'sellPrice')::bigint, 0)
            - coalesce((o.product_snapshot ->> 'basePrice')::bigint, 0),
          0
        )
      ) filter (where o.status = 'SUCCESS'),
      0
    )::bigint as gross_profit
  from public.orders as o
  where (o.created_at at time zone 'Asia/Jakarta')::date between p_from and p_to
  group by report_date, game_name
  order by report_date desc, game_name;
$$;

create or replace function public.complete_manual_refund(
  p_order_id uuid,
  p_actor_id uuid,
  p_note text,
  p_ip text
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_refund_id uuid;
  v_order_code text;
begin
  if length(btrim(coalesce(p_note, ''))) not between 3 and 500 then
    return false;
  end if;

  select o.order_code
    into v_order_code
  from public.orders as o
  where o.id = p_order_id
    and o.status = 'REFUND_MANUAL'
  for update;

  if not found then
    return false;
  end if;

  select r.id
    into v_refund_id
  from public.refunds as r
  where r.order_id = p_order_id
    and r.mode = 'manual'
    and r.status = 'manual_required'
  order by r.created_at desc
  limit 1
  for update;

  if not found then
    return false;
  end if;

  update public.orders
  set status = 'REFUNDED',
      needs_review = false,
      review_reason = null
  where id = p_order_id
    and status = 'REFUND_MANUAL';

  update public.refunds
  set status = 'processed',
      processed_by = p_actor_id,
      note = concat_ws(E'\n', nullif(note, ''), btrim(p_note))
  where id = v_refund_id;

  insert into public.audit_logs (actor_id, action, entity, entity_id, meta, ip)
  values (
    p_actor_id,
    'refund.manual_completed',
    'orders',
    p_order_id::text,
    jsonb_build_object('order_code', v_order_code, 'note', btrim(p_note)),
    nullif(left(p_ip, 64), '')
  );

  return true;
end;
$$;

revoke all on function public.admin_order_summary(date, date) from public, anon, authenticated;
revoke all on function public.admin_sales_report(date, date) from public, anon, authenticated;
revoke all on function public.admin_delete_empty_game(uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.complete_manual_refund(uuid, uuid, text, text) from public, anon, authenticated;

grant execute on function public.admin_order_summary(date, date) to service_role;
grant execute on function public.admin_sales_report(date, date) to service_role;
grant execute on function public.admin_delete_empty_game(uuid, uuid, text) to service_role;
grant execute on function public.complete_manual_refund(uuid, uuid, text, text) to service_role;
