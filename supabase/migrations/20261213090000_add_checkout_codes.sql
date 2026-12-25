create table public.checkout_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null check (code = btrim(code) and code <> ''),
  type text not null check (type in ('referral', 'credit')),
  name text not null check (btrim(name) <> ''),
  user_id uuid references auth.users(id) on delete restrict,
  discount_percentage numeric(5, 2) not null default 0
    check (discount_percentage between 0 and 100),
  credit_terms_days integer check (credit_terms_days > 0),
  is_active boolean not null default true,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint checkout_codes_terms_by_type check (
    (type = 'referral' and credit_terms_days is null)
    or (type = 'credit' and user_id is not null and credit_terms_days is not null)
  )
);

create unique index checkout_codes_code_idx on public.checkout_codes (lower(code));
create index checkout_codes_user_idx on public.checkout_codes (user_id)
  where user_id is not null;

create trigger checkout_codes_set_updated_at
before update on public.checkout_codes
for each row execute function public.set_updated_at();

alter table public.checkout_codes enable row level security;
revoke all privileges on public.checkout_codes from public, anon, authenticated;
grant select, insert, update, delete on public.checkout_codes to service_role;

alter table public.orders
  add column checkout_code_id uuid references public.checkout_codes(id) on delete restrict,
  add column payment_method text check (payment_method in ('card', 'fpx', 'credit')),
  add column credit_terms_days integer check (credit_terms_days > 0),
  add constraint orders_credit_terms check (
    case when payment_method = 'credit' then
      checkout_code_id is not null and customer_id is not null and credit_terms_days is not null
    else credit_terms_days is null end
  );

create index orders_checkout_code_idx on public.orders (checkout_code_id)
  where checkout_code_id is not null;

-- The backend supplies the verified buyer's Supabase user ID as orders.customer_id.
-- Snapshot terms when applying a code, even if the code changes before payment.
create function public.validate_order_checkout_code()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  selected_code public.checkout_codes%rowtype;
begin
  if new.checkout_code_id is null then
    return new;
  end if;

  if tg_op = 'UPDATE' and new.checkout_code_id = old.checkout_code_id then
    if old.payment_method = 'credit' then
      if new.payment_method is distinct from 'credit'
         or new.customer_id is distinct from old.customer_id
         or new.credit_terms_days is distinct from old.credit_terms_days then
        raise exception 'Cannot change the buyer or terms of an applied credit code'
          using errcode = '23514';
      end if;
      return new;
    end if;

    -- Stripe can report the chosen card or FPX method after the referral expires.
    if new.payment_method is distinct from 'credit' then
      return new;
    end if;
  end if;

  select * into selected_code
  from public.checkout_codes
  where id = new.checkout_code_id and is_active
    and (expires_at is null or expires_at > now())
  for share;

  if not found then
    raise exception 'Checkout code is unavailable' using errcode = '23514';
  end if;

  if selected_code.type = 'credit' then
    if new.payment_method is distinct from 'credit'
       or new.customer_id is distinct from selected_code.user_id::text then
      raise exception 'Credit code requires its assigned buyer and credit payment'
        using errcode = '23514';
    end if;
    new.credit_terms_days := selected_code.credit_terms_days;
  elsif new.payment_method = 'credit' then
    raise exception 'Referral codes cannot authorize credit payment' using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger orders_validate_checkout_code
before insert or update of checkout_code_id, customer_id, payment_method, credit_terms_days
on public.orders
for each row execute function public.validate_order_checkout_code();
