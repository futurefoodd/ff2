begin;
set local role service_role;
select plan(7);

-- Explicit test numbers avoid advancing the order sequence, even on rollback.
insert into public.orders (
  id, order_number, payment_status, currency, subtotal, grand_total, stripe_checkout_session_id
) overriding system value values (
  '00000000-0000-4000-8000-000000912001', -912001, 'pending', 'myr', 150, 150, 'cs_test_success'
);

select public.apply_checkout_event(
  '00000000-0000-4000-8000-000000912001', 'cs_test_success', 'pi_test_success', 'paid', 15000, 'myr'
);
select is(
  (select array[status, payment_status, stripe_payment_intent_id, cancellation_reason]
   from public.orders where order_number = -912001),
  array['confirmed', 'paid', 'pi_test_success', null],
  'Payment confirms the order and stores its PaymentIntent'
);

select public.apply_checkout_event(
  '00000000-0000-4000-8000-000000912001', 'cs_test_success', 'pi_test_success', 'paid', 15000, 'myr'
);
select is(
  (select array[status, payment_status, stripe_payment_intent_id]
   from public.orders where order_number = -912001),
  array['confirmed', 'paid', 'pi_test_success'],
  'A duplicate payment preserves the confirmed order and intent'
);

select public.apply_checkout_event(
  '00000000-0000-4000-8000-000000912001', 'cs_test_success', 'pi_test_success', 'attempt_failed', 15000, 'myr'
);
select is(
  (select payment_status from public.orders where order_number = -912001),
  'paid', 'A delayed decline cannot undo a successful payment'
);

select public.apply_checkout_event(
  '00000000-0000-4000-8000-000000912001', 'cs_test_success', 'pi_test_success', 'failed', 15000, 'myr'
);
select is(
  (select array[status, payment_status, cancellation_reason] from public.orders where order_number = -912001),
  array['confirmed', 'paid', null], 'A late asynchronous failure cannot cancel a paid order'
);

select public.apply_checkout_event(
  '00000000-0000-4000-8000-000000912001', 'cs_test_success', null, 'expired', 15000, 'myr'
);
select is(
  (select array[status, payment_status, cancellation_reason] from public.orders where order_number = -912001),
  array['confirmed', 'paid', null], 'A late expiry cannot cancel a paid order'
);

update public.orders set status = 'shipped' where order_number = -912001;
select public.apply_checkout_event(
  '00000000-0000-4000-8000-000000912001', 'cs_test_success', 'pi_test_success', 'paid', 15000, 'myr'
);
select is(
  (select array[status, payment_status] from public.orders where order_number = -912001),
  array['shipped', 'paid'], 'A duplicate payment preserves shipment progress'
);

update public.orders set payment_status = 'refunded' where order_number = -912001;
select public.apply_checkout_event(
  '00000000-0000-4000-8000-000000912001', 'cs_test_success', 'pi_test_success', 'paid', 15000, 'myr'
);
select is(
  (select array[status, payment_status] from public.orders where order_number = -912001),
  array['shipped', 'refunded'], 'A duplicate payment preserves a refund'
);

select * from finish();
rollback;
