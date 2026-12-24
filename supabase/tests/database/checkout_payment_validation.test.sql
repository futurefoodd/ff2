begin;
select plan(8);

insert into public.orders (
  id, order_number, payment_status, currency, subtotal, grand_total,
  stripe_checkout_session_id, stripe_payment_intent_id
) overriding system value values (
  '00000000-0000-4000-8000-000000912006', -912006, 'pending', 'myr', 150, 150,
  'cs_test_validation', 'pi_test_validation'
);

set local role service_role;
select throws_ok(
  $$select public.apply_checkout_event(
    '00000000-0000-4000-8000-000000912006', 'cs_test_validation', 'pi_test_validation', 'paid', 14999, 'myr'
  )$$,
  'P0001', 'Checkout amount or currency does not match order', 'Reject an amount short by one sen'
);
select throws_ok(
  $$select public.apply_checkout_event(
    '00000000-0000-4000-8000-000000912006', 'cs_test_validation', 'pi_test_validation', 'paid', 15000, 'usd'
  )$$,
  'P0001', 'Checkout amount or currency does not match order', 'Reject a different currency'
);
select throws_ok(
  $$select public.apply_checkout_event(
    '00000000-0000-4000-8000-000000912006', 'cs_wrong', 'pi_test_validation', 'paid', 15000, 'myr'
  )$$,
  'P0001', 'Checkout session does not match order', 'Reject a different Checkout Session'
);
select throws_ok(
  $$select public.apply_checkout_event(
    '00000000-0000-4000-8000-000000912006', 'cs_test_validation', 'pi_wrong', 'paid', 15000, 'myr'
  )$$,
  'P0001', 'Payment intent does not match order', 'Reject a different PaymentIntent'
);
select throws_ok(
  $$select public.apply_checkout_event(
    '00000000-0000-4000-8000-000000912007', 'cs_test_validation', 'pi_test_validation', 'paid', 15000, 'myr'
  )$$,
  'P0001', 'Order not found', 'Reject an unknown order ID'
);

-- Valid arguments ensure that only RPC permissions should block these calls.
set local role anon;
select throws_ok(
  $$select public.apply_checkout_event(
    '00000000-0000-4000-8000-000000912006', 'cs_test_validation', 'pi_test_validation', 'paid', 15000, 'myr'
  )$$,
  '42501', 'permission denied for function apply_checkout_event', 'Anonymous clients cannot record payments'
);
set local role authenticated;
select throws_ok(
  $$select public.apply_checkout_event(
    '00000000-0000-4000-8000-000000912006', 'cs_test_validation', 'pi_test_validation', 'paid', 15000, 'myr'
  )$$,
  '42501', 'permission denied for function apply_checkout_event', 'Signed-in clients cannot record payments'
);
reset role;

select is(
  (select array[status, payment_status, stripe_checkout_session_id, stripe_payment_intent_id]
   from public.orders where order_number = -912006),
  array['pending', 'pending', 'cs_test_validation', 'pi_test_validation'],
  'Rejected calls leave the order and its Stripe identifiers unchanged'
);

select * from finish();
rollback;
