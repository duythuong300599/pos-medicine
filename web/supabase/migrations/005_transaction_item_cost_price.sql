-- Migration: 005_transaction_item_cost_price
-- Run in Supabase SQL Editor TRƯỚC khi deploy bản web đọc transaction_items.cost_price.
--
-- Lưu giá nhập tại thời điểm bán vào từng dòng hàng để lãi không đổi khi sau này sửa giá nhập.
--   * Đơn cũ: chưa có dữ liệu lịch sử → điền tạm bằng giá nhập HIỆN TẠI (chỉ gần đúng).
--   * Đơn mới: create_sale tự ghi giá nhập của thuốc lúc bán (đọc trong cùng transaction, đã khoá dòng).
-- Client không cần gửi cost_price nên chạy migration này là đủ cho đơn mới, không phụ thuộc thứ tự deploy.

-- 1. Thêm cột, điền cho đơn cũ rồi mới đặt NOT NULL
alter table public.transaction_items
  add column if not exists cost_price numeric;

update public.transaction_items ti
set cost_price = p.cost_price
from public.products p
where p.id = ti.product_id
  and ti.cost_price is null;

alter table public.transaction_items
  alter column cost_price set not null;

-- 2. create_sale: ghi cost_price lúc bán (thay thế bản trong 004)
create or replace function public.create_sale(p_tx jsonb, p_items jsonb)
returns jsonb
language plpgsql
as $$
declare
  v_tx      public.transactions;
  v_item    jsonb;
  v_pid     uuid;
  v_qty     integer;
  v_before  integer;
  v_after   integer;
  v_cost    numeric;
  v_short   text[] := '{}';
  r         record;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'EMPTY_CART: Giỏ hàng trống';
  end if;

  -- 1. Khoá các sản phẩm liên quan (theo thứ tự id để tránh deadlock)
  perform 1
  from public.products
  where id in (select (i->>'product_id')::uuid from jsonb_array_elements(p_items) i)
  order by id
  for update;

  -- 2. Kiểm tra tồn kho (gộp số lượng nếu cùng sản phẩm xuất hiện nhiều dòng)
  for r in
    select req.product_id, req.qty, p.name, p.stock_quantity
    from (
      select (i->>'product_id')::uuid as product_id, sum((i->>'quantity')::integer) as qty
      from jsonb_array_elements(p_items) i
      group by 1
    ) req
    left join public.products p on p.id = req.product_id
  loop
    if r.name is null then
      v_short := v_short || 'Sản phẩm không tồn tại';
    elsif coalesce(r.stock_quantity, 0) < r.qty then
      v_short := v_short || format('%s (còn %s, cần %s)', r.name, coalesce(r.stock_quantity, 0), r.qty);
    end if;
  end loop;

  if array_length(v_short, 1) > 0 then
    raise exception 'INSUFFICIENT_STOCK: Không đủ tồn kho: %', array_to_string(v_short, '; ');
  end if;

  -- 3. Hoá đơn
  insert into public.transactions
    (transaction_code, subtotal, discount_amount, total_amount, payment_method, notes, sale_date)
  values (
    p_tx->>'transaction_code',
    (p_tx->>'subtotal')::numeric,
    (p_tx->>'discount_amount')::numeric,
    (p_tx->>'total_amount')::numeric,
    p_tx->>'payment_method',
    nullif(p_tx->>'notes', ''),
    coalesce((p_tx->>'sale_date')::timestamptz, now())
  )
  returning * into v_tx;

  -- 4. Dòng hàng (kèm giá nhập lúc bán) + trừ kho + log
  for v_item in select * from jsonb_array_elements(p_items) loop
    v_pid := (v_item->>'product_id')::uuid;
    v_qty := (v_item->>'quantity')::integer;

    -- dòng sản phẩm đã khoá ở bước 1
    select stock_quantity, cost_price into v_before, v_cost from public.products where id = v_pid;
    v_after := v_before - v_qty;

    insert into public.transaction_items
      (transaction_id, product_id, product_name, unit_price, quantity, subtotal, unit_id, unit_name, cost_price)
    values (
      v_tx.id, v_pid, v_item->>'product_name', (v_item->>'unit_price')::numeric, v_qty,
      (v_item->>'subtotal')::numeric, nullif(v_item->>'unit_id', '')::uuid, v_item->>'unit_name',
      coalesce(v_cost, 0)
    );

    update public.products set stock_quantity = v_after, updated_at = now() where id = v_pid;

    insert into public.inventory_logs
      (product_id, change_quantity, quantity_before, quantity_after, reason, reference_id)
    values (v_pid, -v_qty, v_before, v_after, 'sale', v_tx.id);
  end loop;

  return jsonb_build_object(
    'transaction', to_jsonb(v_tx),
    'items', (
      select coalesce(jsonb_agg(to_jsonb(ti)), '[]'::jsonb)
      from public.transaction_items ti
      where ti.transaction_id = v_tx.id
    )
  );
end;
$$;
