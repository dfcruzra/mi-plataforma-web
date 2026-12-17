-- ShopiDa. Ejecutar en SQL Editor después de supabase.sql. No elimina tiendas ni pedidos.
begin;
create schema if not exists shopida_private;
revoke all on schema shopida_private from public,anon,authenticated;
create table if not exists shopida_private.operator(
 singleton boolean primary key default true check(singleton),
 account uuid not null references auth.users(id) on delete cascade, email text not null
);
revoke all on shopida_private.operator from public,anon,authenticated;
-- Identidad fijada a un UUID confirmado. Si falta la cuenta, el acceso queda cerrado.
do $$
declare authorized_email text := 'cruzrangeldanielfernando3@gmail.com';
begin
 delete from shopida_private.operator;
 insert into shopida_private.operator(account,email)
 select id,lower(email) from auth.users where lower(email)=lower(authorized_email) and email_confirmed_at is not null;
 if not found then raise warning 'Confirma la cuenta y vuelve a ejecutar el script para habilitar el panel'; end if;
end $$;
create or replace function public.is_shopida_admin() returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from shopida_private.operator o join auth.users u on u.id=o.account
 where o.account=auth.uid() and lower(u.email)=o.email and u.email_confirmed_at is not null)
$$;
revoke all on function public.is_shopida_admin() from public;
grant execute on function public.is_shopida_admin() to anon,authenticated;

create table if not exists public.platform_settings(
 id int primary key check(id=1), config jsonb not null default '{}' check(jsonb_typeof(config)='object')
);
insert into public.platform_settings(id) values (1) on conflict do nothing;
alter table public.platform_settings enable row level security;
revoke all on public.platform_settings from public,anon,authenticated;
grant select on public.platform_settings to anon,authenticated;
grant update(config) on public.platform_settings to authenticated;
drop policy if exists settings_read on public.platform_settings;
create policy settings_read on public.platform_settings for select using(true);
drop policy if exists operator_edit on public.platform_settings;
create policy operator_edit on public.platform_settings for update to authenticated
 using((select public.is_shopida_admin())) with check((select public.is_shopida_admin()));

alter table public.shops
 add column if not exists slug text,
 add column if not exists custom_domain text,
 add column if not exists plan text check(plan in ('starter','pro')),
 add column if not exists white_label boolean,
 add column if not exists site_type text check(site_type in ('basic','catalog')),
 add column if not exists status text not null default 'active' check(status in ('active','suspended'));
update public.shops set
 slug=coalesce(slug,coalesce(nullif(trim(both '-' from left(regexp_replace(lower(translate(data->>'name','áéíóúñ','aeioun')),'[^a-z0-9]+','-','g'),40)),''),'tienda')||'-'||left(id::text,8)),
 plan=coalesce(plan,case when data->>'plan'='pro' then 'pro' else 'starter' end),
 white_label=coalesce(white_label,data->>'white'='true',false),
 site_type=coalesce(site_type,case when data->>'shop'='false' then 'basic' else 'catalog' end)
where slug is null or plan is null or white_label is null or site_type is null;
alter table public.shops alter column slug set not null, alter column plan set not null,
 alter column plan set default 'starter',alter column white_label set not null,alter column white_label set default false,
 alter column site_type set not null,alter column site_type set default 'catalog';
create unique index if not exists shops_slug_unique on public.shops(lower(slug));
create unique index if not exists shops_domain_unique on public.shops(lower(custom_domain)) where custom_domain is not null;
create or replace function shopida_private.check_shop() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='INSERT' and new.slug is null then new.slug:='tienda-'||new.id::text; end if;
 if new.slug !~ '^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$' or new.slug in ('www','admin','api','app','mail') then raise exception 'Slug no válido';end if;
 if new.plan<>'pro' then new.custom_domain:=null;end if;
 if new.custom_domain is not null and (new.custom_domain !~ '^[a-z0-9][a-z0-9.-]+[.][a-z]{2,}$' or new.custom_domain ~ '(^|[.])(shopida[.]com|netlify[.]app)$') then raise exception 'Dominio no válido';end if;
 new.data:=new.data||jsonb_build_object('plan',new.plan,'white',new.white_label,'site_type',new.site_type,'shop',new.site_type='catalog');
 return new;
end $$;
drop trigger if exists shopida_guard on public.shops;
create trigger shopida_guard before insert or update on public.shops for each row execute function shopida_private.check_shop();
alter table public.shops enable row level security;
revoke insert,update on public.shops from public,anon,authenticated;
revoke insert(plan,white_label,status,custom_domain),update(slug) on public.shops from authenticated;
grant insert(id,data,slug,site_type),update(data,revision,site_type,plan,white_label,status,custom_domain) on public.shops to authenticated;
-- La política original permitía actualizar la propia fila. El disparador protege las columnas reservadas.
create or replace function shopida_private.protect_entitlements() returns trigger language plpgsql set search_path='' as $$
begin
 if (new.plan,new.status,new.white_label,new.custom_domain) is distinct from (old.plan,old.status,old.white_label,old.custom_domain)
 and not public.is_shopida_admin() then raise exception 'Solo el operador puede modificar la suscripción';end if;
 return new;
end $$;
drop trigger if exists shopida_protect on public.shops;
create trigger shopida_protect before update on public.shops for each row execute function shopida_private.protect_entitlements();
drop policy if exists catalog on public.shops;
create policy catalog on public.shops for select using(status='active' or id=(select auth.uid()) or (select public.is_shopida_admin()));
drop policy if exists edit_own on public.shops;
create policy edit_own on public.shops for update to authenticated using((id=(select auth.uid()) and status='active') or (select public.is_shopida_admin()))
 with check((id=(select auth.uid()) and status='active') or (select public.is_shopida_admin()));
drop policy if exists intake on public.requests;
create policy intake on public.requests for insert to anon,authenticated with check(
 payload->>'status'='pending' and payload->>'consent'='2026-12-15'
 and (slot is null or (slot>now() and date_trunc('hour',slot)=slot and extract(hour from slot at time zone 'America/Bogota') between 8 and 17))
 and exists(select 1 from public.shops s where s.id=shop and s.status='active' and
 case kind when 'order' then s.site_type='catalog'
 when 'booking' then s.data->>'agenda'='true' and s.plan='pro'
 when 'quote' then s.site_type='catalog' and s.data->>'quote'='true' and s.plan='pro' else false end)
);
-- Agregados sin exponer contactos o direcciones de los compradores.
create or replace function public.shopida_metrics() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not public.is_shopida_admin() then raise exception 'Acceso denegado';end if;
 return jsonb_build_object('requests',(select count(*) from public.requests),
 'orders',(select count(*) from public.requests where kind='order'),
 'fees',(select jsonb_object_agg(currency,fee) from (
 select payload->>'currency' currency,sum((payload->>'platformFee')::numeric) fee from public.requests
 where kind='order' and payload->>'currency' in ('COP','USD','EUR') and payload->>'platformFee' ~ '^[0-9]{1,12}([.][0-9]{1,2})?$' group by 1) fees));
end $$;
revoke all on function public.shopida_metrics() from public,anon;
grant execute on function public.shopida_metrics() to authenticated;
notify pgrst,'reload schema';
commit;
