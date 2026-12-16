-- Ejecutar una vez en un proyecto nuevo, desde SQL Editor.
begin;
create table public.shops (
  id uuid primary key references auth.users(id) on delete cascade,
  revision integer not null default 0,
  data jsonb not null check(jsonb_typeof(data)='object' and octet_length(data::text)<=2000000)
);
create table public.requests (
  id uuid primary key default gen_random_uuid(),
  shop uuid not null references public.shops(id) on delete cascade,
  kind text not null check(kind in ('order','quote','booking')),
  slot timestamptz,
  payload jsonb not null check(jsonb_typeof(payload)='object' and octet_length(payload::text)<=32000),
  created_at timestamptz not null default now(),
  check((kind='booking')=(slot is not null)),
  unique(shop,slot)
);
create index requests_recent on public.requests(shop,created_at desc);
alter table public.shops enable row level security;
alter table public.requests enable row level security;
revoke all on public.shops,public.requests from public,anon,authenticated;
grant select on public.shops to anon,authenticated;
grant insert(id,data),update(data,revision) on public.shops to authenticated;
grant insert(id,shop,kind,slot,payload) on public.requests to anon,authenticated;
grant select,delete on public.requests to authenticated;
create policy catalog on public.shops for select using(true);
create policy create_own on public.shops for insert to authenticated with check(id=(select auth.uid()));
create policy edit_own on public.shops for update to authenticated
  using(id=(select auth.uid())) with check(id=(select auth.uid()));
create policy owner_inbox on public.requests for select to authenticated
  using(shop=(select auth.uid()));
create policy owner_delete on public.requests for delete to authenticated
  using(shop=(select auth.uid()));
-- Solicitudes no verificadas. No son comprobantes de pago.
create policy intake on public.requests for insert to anon,authenticated with check(
  payload->>'status'='pending' and payload->>'consent'='2026-12-15'
  and (slot is null or (slot>now() and date_trunc('hour',slot)=slot
    and extract(hour from slot at time zone 'America/Bogota') between 8 and 17))
  and exists(select 1 from public.shops s where s.id=shop and
    case kind when 'order' then s.data->>'shop'='true'
      when 'booking' then s.data->>'agenda'='true' and s.data->>'plan'='pro'
      when 'quote' then s.data->>'quote'='true' and s.data->>'plan'='pro'
      else false end)
);
commit;
