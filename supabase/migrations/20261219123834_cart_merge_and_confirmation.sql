-- A lost HTTP response or two tabs signing in must not add the same guest cart twice.
create table public.cart_merges (
  user_id uuid not null references auth.users(id) on delete cascade,
  merge_id uuid not null,
  primary key (user_id, merge_id)
);
alter table public.cart_merges enable row level security;
revoke all on public.cart_merges from public, anon, authenticated;
grant select, insert on public.cart_merges to authenticated;
create policy "Read own cart merges" on public.cart_merges for select to authenticated
  using (user_id = (select auth.uid()));
create policy "Record own cart merges" on public.cart_merges for insert to authenticated
  with check (user_id = (select auth.uid()));

-- Also used for a signed-in add-to-cart, without a merge receipt.
create function public.add_cart_items(p_user_id uuid, p_items jsonb, p_merge_id uuid default null)
returns void language plpgsql security invoker set search_path = ''
as $$
begin
  if auth.uid() is null or auth.uid() is distinct from p_user_id then
    raise exception 'Cart owner mismatch' using errcode = '42501';
  end if;
  if p_merge_id is not null then
    insert into public.cart_merges (user_id, merge_id) values (p_user_id, p_merge_id)
    on conflict do nothing;
    if not found then return; end if;
  end if;

  insert into public.cart_items as cart (user_id, product_id, quantity)
  select p_user_id, item.product_id, item.quantity
  from jsonb_to_recordset(p_items) as item(product_id uuid, quantity integer)
  join public.products p on p.id = item.product_id and p.is_active
  order by item.product_id
  on conflict (user_id, product_id) do update
    set quantity = cart.quantity + excluded.quantity;
  if not found and p_merge_id is null then
    raise exception 'Product unavailable';
  end if;
end;
$$;
revoke all on function public.add_cart_items(uuid,jsonb,uuid) from public, anon;
grant execute on function public.add_cart_items(uuid,jsonb,uuid) to authenticated;

-- Subtract only purchased quantities, in the same transaction as confirmation.
grant select, update (quantity), delete on public.cart_items to service_role;
create function public.remove_confirmed_cart_items()
returns trigger language plpgsql security invoker set search_path = ''
as $$
begin
  merge into public.cart_items c
  using (select product_id, quantity from public.order_items where order_id = new.id) i
  on c.user_id::text = new.customer_id and c.product_id = i.product_id
  when matched and c.quantity <= i.quantity then delete
  when matched then update set quantity = c.quantity - i.quantity;
  return new;
end;
$$;
revoke all on function public.remove_confirmed_cart_items() from public, anon, authenticated;
create trigger orders_remove_confirmed_cart_items after update of status on public.orders
for each row when (
  new.customer_id is not null and old.status in ('pending', 'cancelled') and new.status = 'confirmed'
  and (new.payment_status = 'paid' or new.payment_method = 'credit')
) execute function public.remove_confirmed_cart_items();
