begin;
set local role service_role;
select plan(3);

insert into public.orders (
  id, order_number, payment_status, currency, subtotal, grand_total, stripe_checkout_session_id
) overriding system value values
  ('00000000-0000-4000-8000-000000912003', -912003, 'pending', 'myr', 150, 150, 'cs_test_expiry'),
  ('00000000-0000-4000-8000-000000912004', -912004, 'pending', 'myr', 150, 150, 'cs_test_decline_expiry'),
  ('00000000-0000-4000-8000-000000912005', -912005, 'pending', 'myr', 150, 150, 'cs_test_async');

select public.apply_checkout_event(
  '00000000-0000-4000-8000-000000912003', 'cs_test_expiry', null, 'expired', 15000, 'myr'
);
select is(
  (select array[status, payment_status, cancellation_reason] from public.orders where order_number = -912003),
  array['cancelled', 'unpaid', 'checkout_expired'], 'An abandoned session expires unpaid'
);

select public.apply_checkout_event(
  '00000000-0000-4000-8000-000000912004', 'cs_test_decline_expiry', 'pi_test_expiry', 'attempt_failed', 15000, 'myr'
);
select public.apply_checkout_event(
  '00000000-0000-4000-8000-000000912004', 'cs_test_decline_expiry', null, 'expired', 15000, 'myr'
);
select is(
  (select array[status, payment_status, cancellation_reason] from public.orders where order_number = -912004),
  array['cancelled', 'failed', 'checkout_expired'], 'Expiry preserves a previous payment failure'
);

select public.apply_checkout_event(
  '00000000-0000-4000-8000-000000912005', 'cs_test_async', 'pi_test_async', 'failed', 15000, 'myr'
);
select is(
  (select array[status, payment_status, cancellation_reason, stripe_payment_intent_id]
   from public.orders where order_number = -912005),
  array['cancelled', 'failed', 'payment_failed', 'pi_test_async'],
  'A terminal asynchronous failure cancels the order and records the intent'
);

select * from finish();
rollback;
