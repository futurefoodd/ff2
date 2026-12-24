begin;
select plan(9);

insert into auth.users (id) values
  ('00000000-0000-4000-8000-000000903001'),
  ('00000000-0000-4000-8000-000000903002');
insert into public.products (id, slug, name, price) values
  ('00000000-0000-4000-8000-000000903003', 'cart-test-a', 'A', 10),
  ('00000000-0000-4000-8000-000000903004', 'cart-test-b', 'B', 15);

select ok(not has_function_privilege('anon', 'public.add_cart_items(uuid,jsonb,uuid)', 'execute'),
  'Guests cannot write to the database cart');
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000903001';
select public.add_cart_items(auth.uid(), '[{"product_id":"00000000-0000-4000-8000-000000903003","quantity":2}]');
select public.add_cart_items(auth.uid(), '[
  {"product_id":"00000000-0000-4000-8000-000000903003","quantity":3},
  {"product_id":"00000000-0000-4000-8000-000000903004","quantity":1}
]', '00000000-0000-4000-8000-000000903005');
select is((select array_agg(quantity order by product_id) from public.cart_items), array[5,1],
  'Guest items are added to the existing cart');
select public.add_cart_items(auth.uid(), '[{"product_id":"00000000-0000-4000-8000-000000903003","quantity":3}]',
  '00000000-0000-4000-8000-000000903005');
select is((select sum(quantity) from public.cart_items), 6::bigint, 'Retrying a merge is idempotent');
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000903002';
select is((select count(*) from public.cart_items), 0::bigint, 'A different account has its own cart');
select throws_ok($$select public.add_cart_items('00000000-0000-4000-8000-000000903001', '[]')$$,
  '42501', null, 'Cannot add to another account');
reset role;

set local role service_role;
insert into public.orders (id, order_number, customer_id, stripe_checkout_session_id, subtotal, grand_total)
overriding system value values (
  '00000000-0000-4000-8000-000000903006', -903006, '00000000-0000-4000-8000-000000903001', 'cs_cart_test', 20, 20
);
insert into public.order_items (order_id, product_id, product_name, unit_price, quantity)
values ('00000000-0000-4000-8000-000000903006', '00000000-0000-4000-8000-000000903003', 'A', 10, 2);

select public.apply_checkout_event('00000000-0000-4000-8000-000000903006','cs_cart_test',null,'attempt_failed',2000,'myr');
select is((select sum(quantity) from public.cart_items where user_id = '00000000-0000-4000-8000-000000903001'),
  6::bigint, 'Failed payment retains the entire cart');
select public.apply_checkout_event('00000000-0000-4000-8000-000000903006','cs_cart_test',null,'paid',2000,'myr');
select public.apply_checkout_event('00000000-0000-4000-8000-000000903006','cs_cart_test',null,'paid',2000,'myr');
select is((select array_agg(quantity order by product_id) from public.cart_items where user_id = '00000000-0000-4000-8000-000000903001'),
  array[3,1], 'Confirmation subtracts purchased quantities once, preserving other products');

insert into public.checkout_codes(id, code, type, name, user_id, credit_terms_days)
values ('00000000-0000-4000-8000-000000903007','cart-test-credit','credit','test','00000000-0000-4000-8000-000000903001',30);
insert into public.orders (id, order_number, customer_id, payment_method, checkout_code_id, subtotal, grand_total)
overriding system value values (
  '00000000-0000-4000-8000-000000903008', -903008, '00000000-0000-4000-8000-000000903001','credit',
  '00000000-0000-4000-8000-000000903007', 15, 15
);
insert into public.order_items (order_id, product_id, product_name, unit_price, quantity)
values ('00000000-0000-4000-8000-000000903008','00000000-0000-4000-8000-000000903004','B',15,1);
update public.orders set status = 'confirmed' where order_number = -903008;
select is((select payment_status from public.orders where order_number = -903008), 'unpaid', 'Credit is confirmed unpaid');
select is((select array_agg(quantity) from public.cart_items where user_id = '00000000-0000-4000-8000-000000903001'),
  array[3], 'Credit confirmation removes just the purchased product');
select * from finish();
rollback;
