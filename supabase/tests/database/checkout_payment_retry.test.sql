begin;
set local role service_role;
select plan(3);

insert into public.orders (
  id, order_number, checkout_key, payment_status, currency, subtotal, grand_total, stripe_checkout_session_id
) overriding system value values (
  '00000000-0000-4000-8000-000000912002', -912002, '10000000-0000-4000-8000-000000912002',
  'pending', 'myr', 150, 150, 'cs_test_retry'
);

select public.apply_checkout_event(
  '00000000-0000-4000-8000-000000912002', 'cs_test_retry', 'pi_test_decline', 'attempt_failed', 15000, 'myr'
);
select is(
  (select array[status, payment_status, stripe_payment_intent_id, cancellation_reason]
   from public.orders where order_number = -912002),
  array['pending', 'failed', null, null],
  'A declined attempt leaves the order pending without binding it to a failed intent'
);

select public.apply_checkout_event(
  '00000000-0000-4000-8000-000000912002', 'cs_test_retry', 'pi_test_decline', 'attempt_failed', 15000, 'myr'
);
select is(
  (select array[status, payment_status, stripe_checkout_session_id] from public.orders where order_number = -912002),
  array['pending', 'failed', 'cs_test_retry'], 'Repeated declines keep the session available for retry'
);

-- A later attempt can succeed with a different PaymentIntent on the same checkout.
select public.apply_checkout_event(
  '00000000-0000-4000-8000-000000912002', 'cs_test_retry', 'pi_test_retry', 'paid', 15000, 'myr'
);
select is(
  (select array[status, payment_status, stripe_checkout_session_id, stripe_payment_intent_id, cancellation_reason]
   from public.orders
   where id = '00000000-0000-4000-8000-000000912002'
     and checkout_key = '10000000-0000-4000-8000-000000912002'),
  array['confirmed', 'paid', 'cs_test_retry', 'pi_test_retry', null],
  'A successful retry confirms the original order, checkout key and session'
);

select * from finish();
rollback;
