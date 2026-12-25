begin;
select plan(7);

insert into auth.users (id) values
  ('00000000-0000-4000-8000-000000902001'),
  ('00000000-0000-4000-8000-000000902002');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000902001';
insert into public.addresses (full_name, phone, address_line_1, city, state, postal_code)
values ('Example buyer', '0123456789', 'Test street', 'Example', 'Example', '12345');
select is((select count(*) from public.addresses), 1::bigint, 'Buyer sees their saved address');
select is((select user_id from public.addresses), auth.uid(), 'Owner defaults to the signed-in user');
select ok(not has_column_privilege('authenticated', 'public.addresses', 'user_id', 'INSERT'),
  'The browser cannot assign a different owner');
select ok(not has_table_privilege('authenticated', 'public.addresses', 'UPDATE'),
  'Customers cannot rewrite delivery details on past orders');

set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000902002';
select is((select count(*) from public.addresses), 0::bigint, 'Other buyers cannot see this address');
reset role;
select ok(not has_table_privilege('anon', 'public.addresses', 'SELECT'), 'Guests cannot read saved addresses');

insert into public.orders (order_number) overriding system value values (-902001);
select throws_ok(
  $$insert into public.customer_order_details(order_id, full_name, email, address_id)
    select id, 'Example buyer', 'test@example.invalid', '00000000-0000-4000-8000-000000902003'
    from public.orders where order_number = -902001$$,
  '23503', null, 'Missing delivery address fails the foreign key check'
);
select * from finish();
rollback;
