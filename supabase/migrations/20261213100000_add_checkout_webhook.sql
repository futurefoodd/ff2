alter table public.orders add column cancellation_reason text;

-- Lock the order while applying each Stripe event so concurrent deliveries
-- cannot undo a payment or a later fulfillment state.
create function public.apply_checkout_event(
  p_order_id uuid,
  p_session_id text,
  p_payment_intent_id text,
  p_event text,
  p_amount_total bigint,
  p_currency text
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_order public.orders%rowtype;
begin
  select * into current_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Order not found';
  end if;
  if current_order.stripe_checkout_session_id is distinct from p_session_id then
    raise exception 'Checkout session does not match order';
  end if;
  if p_currency is distinct from current_order.currency
    or p_amount_total is distinct from (current_order.grand_total * 100)::bigint then
    raise exception 'Checkout amount or currency does not match order';
  end if;
  if p_payment_intent_id is not null and current_order.stripe_payment_intent_id is not null
    and p_payment_intent_id <> current_order.stripe_payment_intent_id then
    raise exception 'Payment intent does not match order';
  end if;

  if p_event = 'paid' then
    update public.orders set
      stripe_payment_intent_id = coalesce(p_payment_intent_id, stripe_payment_intent_id),
      payment_status = case when payment_status in ('refunded', 'partially_refunded')
        then payment_status else 'paid' end,
      status = case
        when payment_status in ('refunded', 'partially_refunded') then status
        when status = 'pending' then 'confirmed'
        when status = 'cancelled' and cancellation_reason in ('checkout_expired', 'payment_failed')
          then 'confirmed'
        else status end,
      cancellation_reason = case
        when status = 'cancelled' and cancellation_reason in ('checkout_expired', 'payment_failed')
          and payment_status not in ('refunded', 'partially_refunded') then null
        else cancellation_reason end
    where id = p_order_id;
  elsif p_event in ('expired', 'failed') then
    update public.orders set
      stripe_payment_intent_id = coalesce(p_payment_intent_id, stripe_payment_intent_id),
      status = 'cancelled',
      payment_status = case when p_event = 'failed' then 'failed' else 'unpaid' end,
      cancellation_reason = case when p_event = 'failed' then 'payment_failed' else 'checkout_expired' end
    where id = p_order_id and status = 'pending' and payment_status in ('pending', 'unpaid');
  else
    raise exception 'Unsupported checkout event';
  end if;
end;
$$;

revoke all on function public.apply_checkout_event(uuid, text, text, text, bigint, text) from public, anon, authenticated;
grant execute on function public.apply_checkout_event(uuid, text, text, text, bigint, text) to service_role;
