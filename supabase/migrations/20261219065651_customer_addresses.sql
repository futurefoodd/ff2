-- Addresses are append-only for customers. A different destination gets a new
-- row so an existing order continues to reference its original delivery details.
create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid default auth.uid() references auth.users(id) on delete set null,
  full_name text not null,
  phone text,
  address_line_1 text not null,
  address_line_2 text,
  city text not null,
  state text not null,
  postal_code text not null,
  country_code text not null default 'MY' check (country_code ~ '^[A-Z]{2}$'),
  created_at timestamptz not null default now()
);

create index addresses_user_created_idx on public.addresses (user_id, created_at desc);
alter table public.addresses enable row level security;
revoke all on public.addresses from public, anon, authenticated;
grant select on public.addresses to authenticated, service_role;
grant insert (full_name, phone, address_line_1, address_line_2, city, state, postal_code, country_code)
  on public.addresses to authenticated;

create policy "Customers read their addresses" on public.addresses
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Customers add their addresses" on public.addresses
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and length(btrim(full_name)) between 1 and 120
    and phone is not null and length(btrim(phone)) between 7 and 25
    and length(btrim(address_line_1)) between 1 and 200
    and (address_line_2 is null or length(address_line_2) <= 200)
    and length(btrim(city)) between 1 and 100
    and length(btrim(state)) between 1 and 100
    and length(btrim(postal_code)) between 1 and 20
    and (country_code <> 'MY' or postal_code ~ '^[0-9]{5}$')
  );

-- Copy every existing destination before dropping any columns. Keep guest
-- records private when the order has no matching Supabase Auth identity.
alter table public.customer_order_details add column address_id uuid default gen_random_uuid();

insert into public.addresses (
  id, user_id, full_name, phone, address_line_1, address_line_2, city, state,
  postal_code, country_code, created_at
)
select d.address_id, u.id, d.full_name, d.phone, d.address_line_1, d.address_line_2,
       d.city, d.state, d.postal_code, d.country_code, d.created_at
from public.customer_order_details d
join public.orders o on o.id = d.order_id
left join auth.users u on u.id::text = o.customer_id;

alter table public.customer_order_details
  alter column address_id drop default,
  alter column address_id set not null,
  add constraint customer_order_details_address_id_fkey
    foreign key (address_id) references public.addresses(id) on delete restrict;

create index customer_order_details_address_idx on public.customer_order_details (address_id);

alter table public.customer_order_details
  drop column address_line_1,
  drop column address_line_2,
  drop column city,
  drop column state,
  drop column postal_code,
  drop column country_code;
