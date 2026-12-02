create table if not exists public.gn_home_carousel(id uuid primary key default gen_random_uuid(),title text not null,image_url text not null,sort_order integer not null default 0,active boolean not null default true,created_at timestamptz not null default now(),updated_at timestamptz not null default now());
alter table public.gn_home_carousel enable row level security;
grant select on public.gn_home_carousel to anon,authenticated;
grant insert,update,delete on public.gn_home_carousel to authenticated;
drop policy if exists "gn_home_carousel_public" on public.gn_home_carousel;
create policy "gn_home_carousel_public" on public.gn_home_carousel for select to anon,authenticated using(active=true);
drop policy if exists "gn_home_carousel_admin" on public.gn_home_carousel;
create policy "gn_home_carousel_admin" on public.gn_home_carousel for all to authenticated using((select gn_private.is_admin())) with check((select gn_private.is_admin()));
create index if not exists gn_home_carousel_active_order_idx on public.gn_home_carousel(active,sort_order,created_at);